/**
 * Demo script showing GoogleAIKeyRotator usage
 * This demonstrates the key rotation strategy for handling Google AI Studio rate limits
 */

import { GoogleAIKeyRotator } from './src/server/services/GoogleAIKeyRotator';

// Example API keys (in production, load from environment variables)
const GOOGLE_AI_KEYS = [
  'AIzaSyAb3D111bdTz2DKgPyVDOZw0vqyW0s1lOo', // Key A
  'AIzaSyA9C3D0nrXYRgUl2WsGGVNJTu_V04p4LaY', // Key B
  'AIzaSyALx5FD118mrtOooqMq8iSlfC9zShdk73w', // Key C
  'AIzaSyB-k8vApr1SV5V_FbzyVoCZAYln_tuMdQg', // Key D
];

async function demoGoogleAIKeyRotator() {
  console.log('=== GoogleAIKeyRotator Demo ===\n');

  // Initialize the key rotator
  const keyRotator = new GoogleAIKeyRotator(GOOGLE_AI_KEYS);

  // Example 1: Get next available key
  console.log('Example 1: Getting next available key');
  try {
    const key1 = await keyRotator.getNextKey();
    console.log('Got key:', key1.substring(0, 20) + '...');
    console.log('');
  } catch (error: any) {
    console.error('Error:', error.message);
  }

  // Example 2: Simulate multiple requests
  console.log('Example 2: Simulating 10 requests');
  for (let i = 0; i < 10; i++) {
    try {
      const key = await keyRotator.getNextKey();
      console.log(`Request ${i + 1}: Using ${key.substring(0, 20)}...`);
    } catch (error: any) {
      console.error(`Request ${i + 1} failed:`, error.message);
    }
  }
  console.log('');

  // Example 3: Check usage statistics
  console.log('Example 3: Usage Statistics');
  const stats = keyRotator.getUsageStats();
  console.log('Key Pool Status:');
  Object.entries(stats).forEach(([keyId, stat]) => {
    console.log(`  ${keyId}:`);
    console.log(`    Requests: ${stat.requestCount}/5`);
    console.log(`    Available: ${stat.available}`);
    console.log(`    Quota Remaining: ${stat.quotaRemaining}`);
    console.log(`    Errors: ${stat.errorCount}`);
  });
  console.log('');

  // Example 4: Pool summary
  console.log('Example 4: Pool Summary');
  const summary = keyRotator.getPoolSummary();
  console.log('Total Keys:', summary.totalKeys);
  console.log('Available Keys:', summary.availableKeys);
  console.log('Theoretical Capacity:', summary.theoreticalCapacity, 'requests/minute');
  console.log('Current Capacity:', summary.currentCapacity, 'requests remaining');
  console.log('Utilization:', summary.utilizationPercentage.toFixed(2) + '%');
  console.log('');

  // Example 5: Circuit breaker pattern
  console.log('Example 5: Circuit Breaker Pattern');
  const testKey = await keyRotator.getNextKey();
  console.log('Marking key as failed 3 times to trigger circuit breaker...');
  
  keyRotator.markKeyFailed(testKey);
  keyRotator.markKeyFailed(testKey);
  keyRotator.markKeyFailed(testKey);
  
  const statsAfterFailure = keyRotator.getUsageStats();
  const disabledKey = Object.values(statsAfterFailure).find(s => !s.available);
  if (disabledKey) {
    console.log(`Key ${disabledKey.keyId} disabled after ${disabledKey.errorCount} errors`);
    console.log('Key will be re-enabled after 5 minutes');
  }
  console.log('');

  // Example 6: Handling exhaustion
  console.log('Example 6: Handling Key Exhaustion');
  console.log('Simulating rapid requests to exhaust all keys...');
  
  // Make 20 requests quickly (4 keys × 5 requests = 20 capacity)
  const requests = [];
  for (let i = 0; i < 25; i++) {
    requests.push(
      keyRotator.getNextKey()
        .then(key => ({ success: true, key: key.substring(0, 20) }))
        .catch(error => ({ success: false, error: error.message }))
    );
  }

  const results = await Promise.all(requests);
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log(`Successful requests: ${successful}`);
  console.log(`Failed requests: ${failed}`);
  
  if (failed > 0) {
    console.log('Some requests failed due to key exhaustion');
    console.log('Error message:', results.find(r => !r.success)?.error);
  }
  console.log('');

  // Example 7: Reset keys
  console.log('Example 7: Resetting Keys');
  keyRotator.resetAllKeys();
  console.log('All keys reset');
  
  const statsAfterReset = keyRotator.getPoolSummary();
  console.log('Current Capacity after reset:', statsAfterReset.currentCapacity);
  console.log('');

  // Example 8: Check if keys are available
  console.log('Example 8: Checking Key Availability');
  const hasKeys = keyRotator.hasAvailableKeys();
  console.log('Has available keys:', hasKeys);
  console.log('');

  // Cleanup
  keyRotator.stopResetTimer();
  console.log('=== Demo Complete ===');
}

// Integration example with LLM Service
async function exampleLLMServiceIntegration() {
  console.log('\n=== LLM Service Integration Example ===\n');

  const keyRotator = new GoogleAIKeyRotator(GOOGLE_AI_KEYS);

  // Simulate LLM request with retry logic
  async function makeLLMRequest(prompt: string, maxRetries = 3): Promise<string> {
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        const apiKey = await keyRotator.getNextKey();
        
        // Simulate API call (in production, use actual Google AI SDK)
        console.log(`Attempt ${attempt + 1}: Making request with key ${apiKey.substring(0, 20)}...`);
        
        // Simulate random success/failure
        const success = Math.random() > 0.3;
        
        if (!success) {
          throw new Error('Rate limit exceeded (429)');
        }

        return 'Generated code response';

      } catch (error: any) {
        if (error.message.includes('Rate limit') || error.message.includes('429')) {
          console.log('Rate limit hit, marking key as failed and retrying...');
          const lastKey = await keyRotator.getNextKey();
          keyRotator.markKeyFailed(lastKey);
          attempt++;
          
          if (attempt >= maxRetries) {
            throw new Error('Max retries exceeded');
          }
          
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          throw error;
        }
      }
    }

    throw new Error('Failed to complete request');
  }

  // Make several requests
  try {
    const response1 = await makeLLMRequest('Create a DCF model');
    console.log('Request 1 succeeded:', response1);

    const response2 = await makeLLMRequest('Create an LBO model');
    console.log('Request 2 succeeded:', response2);

    const response3 = await makeLLMRequest('Create scenario analysis');
    console.log('Request 3 succeeded:', response3);

  } catch (error: any) {
    console.error('Request failed:', error.message);
  }

  // Show final stats
  console.log('\nFinal Key Pool Status:');
  const finalStats = keyRotator.getPoolSummary();
  console.log('Utilization:', finalStats.utilizationPercentage.toFixed(2) + '%');
  console.log('Available Keys:', finalStats.availableKeys);

  keyRotator.stopResetTimer();
  console.log('\n=== Integration Example Complete ===');
}

// Run demos
if (require.main === module) {
  (async () => {
    await demoGoogleAIKeyRotator();
    await exampleLLMServiceIntegration();
  })();
}

export { demoGoogleAIKeyRotator, exampleLLMServiceIntegration };
