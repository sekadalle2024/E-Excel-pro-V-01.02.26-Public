# LangGraph Workflow Implementation

## Overview

This document describes the implementation of the LangGraph workflow for the AI Financial Modeler. The workflow orchestrates multiple AI agents to analyze user requests, generate Office.js code, validate it for security, and optimize it for performance.

## Architecture

### Workflow Nodes

The workflow consists of 5 main nodes:

1. **Analyzer Node** (`analyzerNode.ts`)
   - Extracts financial intent from natural language requests
   - Uses LLM to identify model type and parameters
   - Outputs structured `FinancialIntent` object

2. **Code Generator Node** (`codeGeneratorNode.ts`)
   - Generates Office.js code based on financial intent
   - Incorporates validation feedback on retry attempts
   - Uses conversation context for better code generation

3. **Validator Node** (`validatorNode.ts`)
   - Validates generated code using `SecurityValidator`
   - Checks for forbidden patterns and security issues
   - Ensures Office.js best practices are followed

4. **Optimizer Node** (`optimizerNode.ts`)
   - Consolidates multiple `context.sync()` calls
   - Optimizes range operations for better performance
   - Removes redundant load operations

5. **Error Handler Node**
   - Handles workflow failures
   - Provides detailed error information
   - Logs failure context for debugging

### Workflow Flow

```
Start
  ↓
Analyzer
  ↓
Code Generator
  ↓
Validator
  ↓
  ├─ Valid? → Optimizer → End
  ├─ Invalid & Retries < 3? → Code Generator (retry)
  └─ Invalid & Retries ≥ 3? → Error Handler → End
```

### Conditional Routing

The workflow uses conditional edges to implement retry logic:

- **shouldRetry()**: Determines next node after validation
  - Routes to `optimizer` if validation passes
  - Routes to `codeGenerator` if validation fails and retry count < 3
  - Routes to `error_handler` if max retries exceeded

## State Management

### AgentState Interface

```typescript
interface AgentState {
  messages: ChatMessage[];           // Conversation history
  userRequest: string;                // Current user request
  financialIntent?: FinancialIntent;  // Extracted intent
  generatedCode?: string;             // Generated Office.js code
  validationResult?: ValidationResult; // Validation results
  optimizedCode?: string;             // Optimized code
  executionResult?: ExecutionResult;  // Execution results
  retryCount: number;                 // Number of retry attempts
  error?: string;                     // Error message if any
  metadata?: Record<string, any>;     // Additional metadata
}
```

### State Channels

LangGraph channels define how state is updated:

- **messages**: Replaces with new value
- **userRequest**: Replaces with new value
- **financialIntent**: Replaces with new value
- **generatedCode**: Replaces with new value
- **validationResult**: Replaces with new value
- **optimizedCode**: Replaces with new value
- **retryCount**: Increments on retry
- **error**: Replaces with new value
- **metadata**: Merges with existing metadata

## Usage

### Basic Workflow Execution

```typescript
import { LLMService } from './src/server/services/LLMService';
import { SecurityValidator } from './src/server/services/SecurityValidator';
import { createFinancialWorkflow, executeWorkflow } from './src/server/agents/workflow';

// Initialize services
const llmService = new LLMService(GOOGLE_AI_KEYS);
const securityValidator = new SecurityValidator();

// Create workflow
const workflow = createFinancialWorkflow(llmService, securityValidator);

// Execute workflow
const result = await executeWorkflow(
  workflow,
  'Create a 5-year DCF model with 10% discount rate'
);

// Access results
console.log('Financial Intent:', result.financialIntent);
console.log('Optimized Code:', result.optimizedCode);
console.log('Validation Status:', result.validationResult?.isValid);
```

### Streaming Workflow with Progress Updates

```typescript
import { streamWorkflow } from './src/server/agents/workflow';

// Progress callback
const onProgress = (nodeName: string, state: Partial<AgentState>) => {
  console.log(`Completed: ${nodeName}`);
  
  if (nodeName === 'validator') {
    console.log('Validation:', state.validationResult?.isValid);
  }
};

// Execute with streaming
const result = await streamWorkflow(
  workflow,
  'Create a scenario analysis table',
  [],
  onProgress
);
```

### Workflow with Conversation Context

```typescript
const messages: ChatMessage[] = [
  {
    id: '1',
    role: 'user',
    content: 'I need a financial model',
    timestamp: new Date(),
  },
  {
    id: '2',
    role: 'assistant',
    content: 'What type of model?',
    timestamp: new Date(),
  },
];

const result = await executeWorkflow(
  workflow,
  'Create a DCF model',
  messages
);
```

## Node Implementation Details

### Analyzer Node

**Purpose**: Extract structured financial intent from natural language

**Input**: 
- `state.userRequest`: User's natural language request
- `state.messages`: Conversation history

**Output**:
- `financialIntent`: Structured intent with model type and parameters

**Error Handling**:
- Returns default intent if LLM analysis fails
- Logs error details for debugging

### Code Generator Node

**Purpose**: Generate executable Office.js code

**Input**:
- `state.financialIntent`: Extracted financial intent
- `state.userRequest`: Original user request
- `state.messages`: Conversation context
- `state.validationResult`: Validation feedback (on retry)

**Output**:
- `generatedCode`: Office.js code as string
- `retryCount`: Incremented if this is a retry

**Features**:
- Incorporates validation feedback on retries
- Uses last 5 messages for context
- Adjusts temperature for code generation

### Validator Node

**Purpose**: Validate code for security and correctness

**Input**:
- `state.generatedCode`: Code to validate

**Output**:
- `validationResult`: Validation results with errors and warnings

**Validation Checks**:
- Forbidden patterns (eval, Function constructor)
- Excel.run() wrapper requirement
- context.sync() call count
- API whitelist compliance

### Optimizer Node

**Purpose**: Optimize code for performance

**Input**:
- `state.generatedCode`: Validated code

**Output**:
- `optimizedCode`: Optimized code
- `metadata.improvements`: List of improvements made
- `metadata.performanceGain`: Estimated performance gain in ms

**Optimizations**:
- Consolidate multiple context.sync() calls
- Batch similar range operations
- Remove redundant load() calls

## Retry Logic

The workflow implements automatic retry logic for validation failures:

1. **First Attempt**: Generate code → Validate
2. **Validation Fails**: 
   - If retry count < 3: Regenerate with validation feedback
   - If retry count ≥ 3: Route to error handler
3. **Validation Passes**: Proceed to optimizer

### Retry Count Tracking

```typescript
// In Code Generator Node
if (state.validationResult && !state.validationResult.isValid) {
  return {
    ...result,
    retryCount: state.retryCount + 1,
  };
}
```

### Conditional Routing

```typescript
export function shouldRetry(state: AgentState): WorkflowNode {
  if (validationResult.isValid) {
    return 'optimizer';
  }
  
  if (retryCount < MAX_RETRIES) {
    return 'codeGenerator';
  }
  
  return 'error';
}
```

## Error Handling

### Node-Level Error Handling

Each node catches errors and returns them in the state:

```typescript
try {
  // Node logic
  return { result };
} catch (error: any) {
  console.error('[NodeName] Error:', error);
  return {
    error: `Failed: ${error.message}`,
    metadata: {
      ...state.metadata,
      nodeError: error.message,
    },
  };
}
```

### Workflow-Level Error Handling

The error handler node processes workflow failures:

```typescript
workflow.addNode('error_handler', async (state: AgentState) => {
  const errorMessage = state.error || 'Unknown error';
  const validationErrors = state.validationResult?.errors
    .map(e => e.message)
    .join('; ');
  
  return {
    error: `Workflow failed: ${errorMessage}. ${validationErrors}`,
    metadata: {
      ...state.metadata,
      workflowFailed: true,
      failureTimestamp: new Date().toISOString(),
    },
  };
});
```

## Performance Considerations

### Optimization Strategies

1. **Context.sync() Consolidation**
   - Reduces round-trips to Excel
   - Target: 1 sync per logical operation group
   - Estimated gain: 75ms per sync eliminated

2. **Range Operation Batching**
   - Groups similar range operations
   - Reduces API calls
   - Future enhancement (placeholder implemented)

3. **Load Operation Deduplication**
   - Removes redundant property loads
   - Reduces data transfer
   - Future enhancement (placeholder implemented)

### Performance Metrics

The workflow tracks performance metrics in metadata:

```typescript
{
  workflowStartTime: '2024-01-31T10:00:00.000Z',
  analyzerCompleted: true,
  analysisTimestamp: '2024-01-31T10:00:01.500Z',
  codeGeneratorCompleted: true,
  generationTimestamp: '2024-01-31T10:00:03.200Z',
  validatorCompleted: true,
  validationTimestamp: '2024-01-31T10:00:03.500Z',
  optimizerCompleted: true,
  optimizationTimestamp: '2024-01-31T10:00:04.000Z',
  improvements: ['Reduced context.sync() calls from 3 to 1'],
  performanceGain: 150, // ms
}
```

## Testing

### Unit Tests

Test individual nodes in isolation:

```typescript
describe('analyzerNode', () => {
  it('should extract financial intent', async () => {
    const state: AgentState = {
      userRequest: 'Create a DCF model',
      messages: [],
      retryCount: 0,
    };
    
    const result = await analyzerNode(state, mockLLMService);
    
    expect(result.financialIntent).toBeDefined();
    expect(result.financialIntent?.modelType).toBe('dcf');
  });
});
```

### Integration Tests

Test complete workflow execution:

```typescript
describe('Financial Workflow', () => {
  it('should complete workflow successfully', async () => {
    const workflow = createFinancialWorkflow(llmService, validator);
    const result = await executeWorkflow(workflow, 'Create a DCF model');
    
    expect(result.optimizedCode).toBeDefined();
    expect(result.validationResult?.isValid).toBe(true);
    expect(result.error).toBeUndefined();
  });
});
```

## Monitoring and Observability

### Logging

Each node logs its progress:

```typescript
console.log('[AnalyzerNode] Starting analysis');
console.log('[CodeGeneratorNode] Code generated', { codeLength: 1234 });
console.log('[ValidatorNode] Validation completed', { 
  isValid: true, 
  securityScore: 95 
});
console.log('[OptimizerNode] Optimization completed', { 
  improvements: ['Reduced syncs'] 
});
```

### Metrics

Track workflow metrics:

- Workflow execution time
- Node execution times
- Retry counts
- Validation success rate
- Security scores
- Performance gains

## Future Enhancements

1. **Advanced Optimization**
   - AST-based code transformation
   - Intelligent range operation batching
   - Load operation deduplication

2. **Caching**
   - Cache validated code by hash
   - Cache financial intent extraction
   - Cache optimization results

3. **Parallel Execution**
   - Run independent validations in parallel
   - Parallel optimization passes

4. **Custom Nodes**
   - Cost estimation node
   - Formula validation node
   - Excel compatibility checker

5. **Workflow Variants**
   - Fast mode (skip optimization)
   - Strict mode (enhanced validation)
   - Debug mode (detailed logging)

## Troubleshooting

### Common Issues

**Issue**: Workflow fails with "No code generated"
- **Cause**: LLM service error or rate limit
- **Solution**: Check API keys and rate limits

**Issue**: Validation always fails
- **Cause**: Generated code doesn't meet security requirements
- **Solution**: Review validation errors and adjust prompts

**Issue**: Max retries exceeded
- **Cause**: LLM unable to generate valid code
- **Solution**: Simplify user request or adjust validation rules

**Issue**: Workflow hangs
- **Cause**: LLM service timeout
- **Solution**: Implement timeout in LLM service calls

## References

- [LangGraph Documentation](https://langchain-ai.github.io/langgraph/)
- [Office.js API Reference](https://learn.microsoft.com/en-us/office/dev/add-ins/reference/overview/excel-add-ins-reference-overview)
- [Google Generative AI](https://ai.google.dev/docs)

## Files

- `src/server/agents/analyzerNode.ts` - Analyzer node implementation
- `src/server/agents/codeGeneratorNode.ts` - Code generator node
- `src/server/agents/validatorNode.ts` - Validator node
- `src/server/agents/optimizerNode.ts` - Optimizer node
- `src/server/agents/conditionalEdges.ts` - Conditional routing logic
- `src/server/agents/workflow.ts` - Workflow definition and execution
- `src/server/agents/index.ts` - Module exports
- `demo-langgraph-workflow.ts` - Usage examples and demos
