/**
 * Demo: LangGraph Workflow Usage
 * 
 * This file demonstrates how to use the Financial Agent workflow
 * to process user requests and generate Office.js code.
 */

import { config } from 'dotenv';
import { LLMService } from './src/server/services/LLMService';
import { SecurityValidator } from './src/server/services/SecurityValidator';
import { createFinancialWorkflow, executeWorkflow, streamWorkflow } from './src/server/agents/workflow';
import { ChatMessage } from './src/shared/types/chat';

// Load environment variables
config();

// Google AI API keys (from environment or hardcoded for demo)
const GOOGLE_AI_KEYS = [
  process.env.GOOGLE_AI_KEY_1 || 'AIzaSyAb3D111bdTz2DKgPyVDOZw0vqyW0s1lOo',
  process.env.GOOGLE_AI_KEY_2 || 'AIzaSyA9C3D0nrXYRgUl2WsGGVNJTu_V04p4LaY',
  process.env.GOOGLE_AI_KEY_3 || 'AIzaSyALx5FD118mrtOooqMq8iSlfC9zShdk73w',
];

/**
 * Demo 1: Basic workflow execution
 */
async function demo1_BasicWorkflow() {
  console.log('\n=== Demo 1: Basic Workflow Execution ===\n');

  // Initialize services
  const llmService = new LLMService(GOOGLE_AI_KEYS);
  const securityValidator = new SecurityValidator();

  // Create workflow
  const workflow = createFinancialWorkflow(llmService, securityValidator);

  // User request
  const userRequest = 'Create a 5-year DCF model with 10% discount rate';

  // Execute workflow
  const result = await executeWorkflow(workflow, userRequest);

  // Display results
  console.log('Workflow Result:');
  console.log('- Financial Intent:', result.financialIntent);
  console.log('- Validation Status:', result.validationResult?.isValid ? 'PASSED' : 'FAILED');
  console.log('- Security Score:', result.validationResult?.securityScore);
  console.log('- Retry Count:', result.retryCount);
  console.log('- Has Optimized Code:', !!result.optimizedCode);
  
  if (result.optimizedCode) {
    console.log('\nGenerated Code (first 200 chars):');
    console.log(result.optimizedCode.substring(0, 200) + '...');
  }

  if (result.error) {
    console.error('\nError:', result.error);
  }

  // Cleanup
  llmService.cleanup();
}

/**
 * Demo 2: Streaming workflow execution with progress updates
 */
async function demo2_StreamingWorkflow() {
  console.log('\n=== Demo 2: Streaming Workflow Execution ===\n');

  // Initialize services
  const llmService = new LLMService(GOOGLE_AI_KEYS);
  const securityValidator = new SecurityValidator();

  // Create workflow
  const workflow = createFinancialWorkflow(llmService, securityValidator);

  // User request
  const userRequest = 'Create a scenario analysis table with 3 scenarios: base, optimistic, pessimistic';

  // Progress callback
  const onProgress = (nodeName: string, state: any) => {
    console.log(`✓ Completed: ${nodeName}`);
    
    if (nodeName === 'analyzer' && state.financialIntent) {
      console.log(`  → Model Type: ${state.financialIntent.modelType}`);
    }
    
    if (nodeName === 'validator' && state.validationResult) {
      console.log(`  → Validation: ${state.validationResult.isValid ? 'PASSED' : 'FAILED'}`);
      if (!state.validationResult.isValid) {
        console.log(`  → Errors: ${state.validationResult.errors.length}`);
      }
    }
    
    if (nodeName === 'optimizer' && state.metadata?.improvements) {
      console.log(`  → Improvements: ${state.metadata.improvements.join(', ')}`);
    }
  };

  // Execute workflow with streaming
  const result = await streamWorkflow(workflow, userRequest, [], onProgress);

  console.log('\nFinal Result:');
  console.log('- Success:', !result.error);
  console.log('- Retry Count:', result.retryCount);
  
  if (result.optimizedCode) {
    console.log('- Code Length:', result.optimizedCode.length, 'characters');
  }

  // Cleanup
  llmService.cleanup();
}

/**
 * Demo 3: Workflow with conversation context
 */
async function demo3_WorkflowWithContext() {
  console.log('\n=== Demo 3: Workflow with Conversation Context ===\n');

  // Initialize services
  const llmService = new LLMService(GOOGLE_AI_KEYS);
  const securityValidator = new SecurityValidator();

  // Create workflow
  const workflow = createFinancialWorkflow(llmService, securityValidator);

  // Previous conversation messages
  const messages: ChatMessage[] = [
    {
      id: '1',
      role: 'user',
      content: 'I need to create a financial model',
      timestamp: new Date(),
      conversationId: 'demo-conversation',
    },
    {
      id: '2',
      role: 'assistant',
      content: 'I can help you create various financial models. What type would you like?',
      timestamp: new Date(),
      conversationId: 'demo-conversation',
    },
  ];

  // Current user request (with context)
  const userRequest = 'Create a DCF model for a 5-year projection';

  // Execute workflow with context
  const result = await executeWorkflow(workflow, userRequest, messages);

  console.log('Workflow Result:');
  console.log('- Model Type:', result.financialIntent?.modelType);
  console.log('- Parameters:', result.financialIntent?.parameters);
  console.log('- Validation:', result.validationResult?.isValid ? 'PASSED' : 'FAILED');
  console.log('- Retry Count:', result.retryCount);

  // Cleanup
  llmService.cleanup();
}

/**
 * Demo 4: Handling validation failures and retries
 */
async function demo4_ValidationRetries() {
  console.log('\n=== Demo 4: Validation Failures and Retries ===\n');

  // Initialize services
  const llmService = new LLMService(GOOGLE_AI_KEYS);
  const securityValidator = new SecurityValidator();

  // Create workflow
  const workflow = createFinancialWorkflow(llmService, securityValidator);

  // Request that might generate code needing refinement
  const userRequest = 'Create a complex LBO model with debt schedule and equity waterfall';

  // Progress callback to track retries
  let validationAttempts = 0;
  const onProgress = (nodeName: string, state: any) => {
    if (nodeName === 'validator') {
      validationAttempts++;
      console.log(`Validation Attempt ${validationAttempts}:`);
      console.log(`  - Valid: ${state.validationResult?.isValid}`);
      console.log(`  - Errors: ${state.validationResult?.errors.length || 0}`);
      console.log(`  - Warnings: ${state.validationResult?.warnings.length || 0}`);
      console.log(`  - Security Score: ${state.validationResult?.securityScore}`);
    }
    
    if (nodeName === 'codeGenerator' && validationAttempts > 0) {
      console.log(`Retry ${validationAttempts}: Regenerating code with validation feedback`);
    }
  };

  // Execute workflow
  const result = await streamWorkflow(workflow, userRequest, [], onProgress);

  console.log('\nFinal Result:');
  console.log('- Total Validation Attempts:', validationAttempts);
  console.log('- Final Retry Count:', result.retryCount);
  console.log('- Success:', !result.error);

  if (result.error) {
    console.error('- Error:', result.error);
  }

  // Cleanup
  llmService.cleanup();
}

/**
 * Demo 5: Monitoring key pool status during workflow
 */
async function demo5_KeyPoolMonitoring() {
  console.log('\n=== Demo 5: Key Pool Monitoring ===\n');

  // Initialize services
  const llmService = new LLMService(GOOGLE_AI_KEYS);
  const securityValidator = new SecurityValidator();

  // Create workflow
  const workflow = createFinancialWorkflow(llmService, securityValidator);

  // Display initial key pool status
  console.log('Initial Key Pool Status:');
  const initialStatus = llmService.getKeyPoolStatus();
  console.log(JSON.stringify(initialStatus, null, 2));

  // Execute multiple requests
  const requests = [
    'Create a DCF model',
    'Create a scenario analysis',
    'Create an LBO model',
  ];

  for (const request of requests) {
    console.log(`\nProcessing: "${request}"`);
    await executeWorkflow(workflow, request);
    
    // Check key pool status after each request
    const status = llmService.getKeyPoolStatus();
    console.log('Key Pool Summary:', status.summary);
  }

  // Display final key pool status
  console.log('\nFinal Key Pool Status:');
  const finalStatus = llmService.getKeyPoolStatus();
  console.log(JSON.stringify(finalStatus, null, 2));

  // Cleanup
  llmService.cleanup();
}

/**
 * Run all demos
 */
async function runAllDemos() {
  try {
    await demo1_BasicWorkflow();
    await demo2_StreamingWorkflow();
    await demo3_WorkflowWithContext();
    await demo4_ValidationRetries();
    await demo5_KeyPoolMonitoring();
    
    console.log('\n=== All Demos Completed Successfully ===\n');
  } catch (error) {
    console.error('Demo failed:', error);
    process.exit(1);
  }
}

// Run demos if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllDemos();
}

export {
  demo1_BasicWorkflow,
  demo2_StreamingWorkflow,
  demo3_WorkflowWithContext,
  demo4_ValidationRetries,
  demo5_KeyPoolMonitoring,
};
