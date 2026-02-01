/**
 * LLMService - Manages LLM interactions with Google AI (Gemini) and key rotation
 * 
 * Features:
 * - Integration with GoogleAIKeyRotator for rate limit management
 * - Streaming support for real-time code generation
 * - Retry logic for rate limit errors (429 status)
 * - Intent extraction from natural language
 * - Prompt building with context management
 */

// Type declarations for Node.js globals
declare const console: any;
declare function setTimeout(callback: () => void, ms: number): any;

import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAIKeyRotator } from './GoogleAIKeyRotator.js';
import { FinancialIntent } from '../../shared/types/financial.js';
import { ChatMessage } from '../../shared/types/chat.js';
import { FINANCIAL_AGENT_SYSTEM_PROMPT } from '../../shared/constants/prompts.js';

interface GenerateCodeOptions {
  userRequest: string;
  context?: ChatMessage[];
  financialIntent?: FinancialIntent;
  temperature?: number;
}

interface StreamChunk {
  text: string;
  isComplete: boolean;
}

export class LLMService {
  private keyRotator: GoogleAIKeyRotator;
  private readonly MODEL_NAME = 'gemini-2.0-flash-exp';
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 1000;

  constructor(apiKeys: string[]) {
    this.keyRotator = new GoogleAIKeyRotator(apiKeys);
  }

  /**
   * Generate Office.js code based on user request
   * @param options - Generation options including user request and context
   * @returns Promise<string> - Generated Office.js code
   */
  public async generateCode(options: GenerateCodeOptions): Promise<string> {
    const { userRequest, context = [], financialIntent, temperature = 0.7 } = options;

    const prompt = this.buildPrompt(userRequest, context, financialIntent);
    
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      try {
        const apiKey = await this.keyRotator.getNextKey();
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: this.MODEL_NAME });

        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: 2048,
          },
        });

        const response = result.response;
        const generatedText = response.text();

        return this.extractCodeFromResponse(generatedText);
      } catch (error: any) {
        lastError = error;

        // Check if it's a rate limit error
        if (this.isRateLimitError(error)) {
          console.warn(`Rate limit hit on attempt ${attempt + 1}, retrying...`);
          await this.sleep(this.RETRY_DELAY_MS * (attempt + 1));
          continue;
        }

        // For other errors, mark key as failed and retry
        console.error('Error generating code:', error);
        await this.sleep(this.RETRY_DELAY_MS);
      }
    }

    throw new Error(`Failed to generate code after ${this.MAX_RETRIES} attempts: ${lastError?.message}`);
  }

  /**
   * Stream code generation response chunk by chunk
   * @param options - Generation options
   * @returns AsyncGenerator<StreamChunk> - Stream of text chunks
   */
  public async *streamResponse(options: GenerateCodeOptions): AsyncGenerator<StreamChunk> {
    const { userRequest, context = [], financialIntent, temperature = 0.7 } = options;

    const prompt = this.buildPrompt(userRequest, context, financialIntent);

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.MAX_RETRIES; attempt++) {
      try {
        const apiKey = await this.keyRotator.getNextKey();
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: this.MODEL_NAME });

        const result = await model.generateContentStream({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: 2048,
          },
        });

        for await (const chunk of result.stream) {
          const chunkText = chunk.text();
          yield {
            text: chunkText,
            isComplete: false,
          };
        }

        yield {
          text: '',
          isComplete: true,
        };

        return;
      } catch (error: any) {
        lastError = error;

        if (this.isRateLimitError(error)) {
          console.warn(`Rate limit hit on attempt ${attempt + 1}, retrying...`);
          await this.sleep(this.RETRY_DELAY_MS * (attempt + 1));
          continue;
        }

        console.error('Error streaming response:', error);
        await this.sleep(this.RETRY_DELAY_MS);
      }
    }

    throw new Error(`Failed to stream response after ${this.MAX_RETRIES} attempts: ${lastError?.message}`);
  }

  /**
   * Analyze user request to extract financial intent
   * @param userMessage - User's natural language request
   * @returns Promise<FinancialIntent> - Extracted financial intent
   */
  public async analyzeRequest(userMessage: string): Promise<FinancialIntent> {
    const analysisPrompt = `Analyze the following user request and extract the financial modeling intent.

User Request: "${userMessage}"

Return a JSON object with:
{
  "modelType": "dcf" | "lbo" | "scenario" | "sensitivity" | "custom",
  "parameters": { key-value pairs of relevant parameters },
  "targetWorksheet": "worksheet name if specified",
  "targetRange": "range address if specified",
  "description": "brief description of what the user wants"
}

Only return the JSON object, no additional text.`;

    try {
      const apiKey = await this.keyRotator.getNextKey();
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: this.MODEL_NAME });

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: analysisPrompt }] }],
        generationConfig: {
          temperature: 0.3, // Lower temperature for more consistent JSON
          maxOutputTokens: 512,
        },
      });

      const response = result.response.text();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from response');
      }

      const intent = JSON.parse(jsonMatch[0]) as FinancialIntent;
      return intent;
    } catch (error: any) {
      console.error('Error analyzing request:', error);
      
      // Return a default intent if analysis fails
      return {
        modelType: 'custom',
        parameters: {},
        description: userMessage,
      };
    }
  }

  /**
   * Build prompt combining system prompt, context, and user request
   * @param userRequest - User's request
   * @param context - Previous conversation messages
   * @param financialIntent - Extracted financial intent
   * @returns string - Complete prompt
   */
  private buildPrompt(
    userRequest: string,
    context: ChatMessage[],
    financialIntent?: FinancialIntent
  ): string {
    let prompt = FINANCIAL_AGENT_SYSTEM_PROMPT + '\n\n';

    // Add context from previous messages
    if (context.length > 0) {
      prompt += 'Previous conversation:\n';
      context.slice(-5).forEach((msg) => {
        prompt += `${msg.role}: ${msg.content}\n`;
      });
      prompt += '\n';
    }

    // Add financial intent if available
    if (financialIntent) {
      prompt += `Financial Intent:\n`;
      prompt += `- Model Type: ${financialIntent.modelType}\n`;
      prompt += `- Parameters: ${JSON.stringify(financialIntent.parameters, null, 2)}\n`;
      if (financialIntent.targetWorksheet) {
        prompt += `- Target Worksheet: ${financialIntent.targetWorksheet}\n`;
      }
      if (financialIntent.targetRange) {
        prompt += `- Target Range: ${financialIntent.targetRange}\n`;
      }
      prompt += '\n';
    }

    // Add current user request
    prompt += `Current User Request:\n${userRequest}\n\n`;
    prompt += 'Generate complete, executable Office.js code following all best practices and security requirements.';

    return prompt;
  }

  /**
   * Extract code block from LLM response
   * @param response - Raw LLM response text
   * @returns string - Extracted code
   */
  private extractCodeFromResponse(response: string): string {
    // Try to extract code from markdown code blocks
    const codeBlockMatch = response.match(/```(?:typescript|javascript|ts|js)?\n([\s\S]*?)```/);
    
    if (codeBlockMatch) {
      return codeBlockMatch[1].trim();
    }

    // If no code block found, return the entire response
    return response.trim();
  }

  /**
   * Check if error is a rate limit error
   * @param error - Error object
   * @returns boolean - True if rate limit error
   */
  private isRateLimitError(error: any): boolean {
    return (
      error?.status === 429 ||
      error?.message?.includes('rate limit') ||
      error?.message?.includes('quota exceeded') ||
      error?.message?.includes('429')
    );
  }

  /**
   * Get current key pool status for monitoring
   * @returns Key pool statistics
   */
  public getKeyPoolStatus(): { stats: any; summary: any } {
    return {
      stats: this.keyRotator.getUsageStats(),
      summary: this.keyRotator.getPoolSummary(),
    };
  }

  /**
   * Sleep utility for retry delays
   * @param ms - Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    this.keyRotator.stopResetTimer();
  }
}
