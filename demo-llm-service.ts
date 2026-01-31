/**
 * Demo script for LLMService
 * 
 * This demonstrates:
 * - Code generation with key rotation
 * - Streaming responses
 * - Intent analysis
 * - Key pool monitoring
 */

import { LLMService } from './src/server/services/LLMService';
import { ChatMessage } from './src/shared/types/chat';

async function main() {
  // Initialize with multiple API keys (use environment variables in production)
  const apiKeys = [
    process.env.GOOGLE_AI_KEY_1 || 'test-key-1',
    process.env.GOOGLE_AI_KEY_2 || 'test-key-2',
    process.env.GOOGLE_AI_KEY_3 || 'test-key-3',
  ];

  const llmService = new LLMService(apiKeys);

  console.log('=== LLM Service Demo ===\n');

  // Demo 1: Analyze user request
  console.log('1. Analyzing user request...');
  const userRequest = 'Create a DCF model with 5 year projections and 10% discount rate';
  
  try {
    const intent = await llmService.analyzeRequest(userRequest);
    console.log('Extracted Intent:', JSON.stringify(intent, null, 2));
  } catch (error: any) {
    console.error('Intent analysis failed:', error.message);
  }

  console.log('\n---\n');

  // Demo 2: Generate code
  console.log('2. Generating Office.js code...');
  
  try {
    const code = await llmService.generateCode({
      userRequest: 'Create a simple table with headers Revenue, Cost, Profit in cells A1:C1',
      temperature: 0.7,
    });
    
    console.log('Generated Code:');
    console.log(code);
  } catch (error: any) {
    console.error('Code generation failed:', error.message);
  }

  console.log('\n---\n');

  // Demo 3: Stream response
  console.log('3. Streaming code generation...');
  
  try {
    const context: ChatMessage[] = [
      {
        id: '1',
        role: 'user',
        content: 'I need a financial model',
        timestamp: new Date(),
      },
    ];

    let fullResponse = '';
    
    for await (const chunk of llmService.streamResponse({
      userRequest: 'Add formulas to calculate profit as revenue minus cost',
      context,
      temperature: 0.7,
    })) {
      if (!chunk.isComplete) {
        process.stdout.write(chunk.text);
        fullResponse += chunk.text;
      } else {
        console.log('\n\nStreaming complete!');
      }
    }
  } catch (error: any) {
    console.error('Streaming failed:', error.message);
  }

  console.log('\n---\n');

  // Demo 4: Monitor key pool
  console.log('4. Key pool status:');
  const status = llmService.getKeyPoolStatus();
  
  console.log('\nPool Summary:');
  console.log(`- Total Keys: ${status.summary.totalKeys}`);
  console.log(`- Available Keys: ${status.summary.availableKeys}`);
  console.log(`- Current Capacity: ${status.summary.currentCapacity}`);
  console.log(`- Utilization: ${status.summary.utilizationPercentage.toFixed(2)}%`);
  
  console.log('\nIndividual Key Stats:');
  Object.entries(status.stats).forEach(([keyId, stats]) => {
    console.log(`- ${keyId}:`);
    console.log(`  Requests: ${stats.requestCount}/5`);
    console.log(`  Available: ${stats.available}`);
    console.log(`  Errors: ${stats.errorCount}`);
  });

  // Cleanup
  llmService.cleanup();
  
  console.log('\n=== Demo Complete ===');
}

// Run demo
main().catch(console.error);
