/**
 * Optimizer Node - Optimizes validated code for performance
 * 
 * This node consolidates context.sync() calls and optimizes
 * range operations to improve execution performance.
 */

// Type declarations for Node.js globals
declare const console: any;

import { AgentState } from '../../shared/types/agent.js';

/**
 * Optimizer node function
 * Optimizes code by consolidating sync calls and improving performance
 * 
 * @param state - Current agent state
 * @returns Updated agent state with optimizedCode
 */
export async function optimizerNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  try {
    console.log('[OptimizerNode] Starting code optimization');
    
    const { generatedCode } = state;

    if (!generatedCode) {
      console.error('[OptimizerNode] No code to optimize');
      return {
        error: 'No code available for optimization',
        metadata: {
          ...state.metadata,
          optimizerError: 'Missing generated code',
        },
      };
    }

    // Perform optimizations
    let optimizedCode = generatedCode;
    const improvements: string[] = [];

    // 1. Consolidate multiple context.sync() calls
    const syncOptimization = consolidateContextSync(optimizedCode);
    if (syncOptimization.improved) {
      optimizedCode = syncOptimization.code;
      improvements.push(`Reduced context.sync() calls from ${syncOptimization.originalCount} to ${syncOptimization.optimizedCount}`);
    }

    // 2. Optimize range operations (batch similar operations)
    const rangeOptimization = optimizeRangeOperations(optimizedCode);
    if (rangeOptimization.improved) {
      optimizedCode = rangeOptimization.code;
      improvements.push('Batched range operations for better performance');
    }

    // 3. Remove redundant load() calls
    const loadOptimization = removeRedundantLoads(optimizedCode);
    if (loadOptimization.improved) {
      optimizedCode = loadOptimization.code;
      improvements.push('Removed redundant load() calls');
    }

    console.log('[OptimizerNode] Optimization completed', {
      improvementsCount: improvements.length,
      improvements,
      originalLength: generatedCode.length,
      optimizedLength: optimizedCode.length,
    });

    return {
      optimizedCode,
      metadata: {
        ...state.metadata,
        optimizerCompleted: true,
        optimizationTimestamp: new Date().toISOString(),
        improvements,
        performanceGain: calculatePerformanceGain(generatedCode, optimizedCode),
      },
    };
  } catch (error: any) {
    console.error('[OptimizerNode] Error during optimization:', error);
    
    // If optimization fails, use the original generated code
    return {
      optimizedCode: state.generatedCode,
      metadata: {
        ...state.metadata,
        optimizerError: error.message,
        optimizationSkipped: true,
      },
    };
  }
}

/**
 * Consolidate multiple context.sync() calls into fewer calls
 */
function consolidateContextSync(code: string): {
  code: string;
  improved: boolean;
  originalCount: number;
  optimizedCount: number;
} {
  const syncPattern = /await\s+context\.sync\s*\(\s*\)\s*;?/g;
  const matches = code.match(syncPattern);
  const originalCount = matches ? matches.length : 0;

  // If there are 2 or fewer syncs, no optimization needed
  if (originalCount <= 2) {
    return {
      code,
      improved: false,
      originalCount,
      optimizedCount: originalCount,
    };
  }

  // Strategy: Keep only the last context.sync() before any read operations
  // This is a simplified optimization - in production, would need more sophisticated analysis
  
  // For now, we'll just ensure there's one sync at the end of the Excel.run block
  // Remove intermediate syncs but keep the final one
  let optimizedCode = code;
  let syncCount = 0;
  
  // Find the position of the last sync
  const lastSyncMatch = code.match(/await\s+context\.sync\s*\(\s*\)\s*;?(?![\s\S]*await\s+context\.sync)/);
  
  if (lastSyncMatch && lastSyncMatch.index !== undefined) {
    // Remove all syncs except the last one
    optimizedCode = code.replace(syncPattern, (match, offset) => {
      if (offset === lastSyncMatch.index) {
        syncCount++;
        return match; // Keep the last sync
      }
      return ''; // Remove other syncs
    });
  }

  const optimizedCount = syncCount || 1;

  return {
    code: optimizedCode,
    improved: originalCount > optimizedCount,
    originalCount,
    optimizedCount,
  };
}

/**
 * Optimize range operations by batching similar operations
 */
function optimizeRangeOperations(code: string): {
  code: string;
  improved: boolean;
} {
  // This is a placeholder for range optimization logic
  // In production, would analyze and batch similar range operations
  
  // Check if there are opportunities for optimization (for future implementation)
  // const rangeGetPattern = /\.getRange\s*\(/g;
  // const rangeMatches = code.match(rangeGetPattern);
  
  // If there are many range operations, suggest batching (but don't modify code)
  // Actual implementation would require AST parsing and transformation
  
  return {
    code,
    improved: false, // Not implementing actual transformation yet
  };
}

/**
 * Remove redundant load() calls on the same object
 */
function removeRedundantLoads(code: string): {
  code: string;
  improved: boolean;
} {
  // This is a placeholder for load optimization logic
  // In production, would track which properties are already loaded
  
  // Check if there are multiple loads (for future implementation)
  // const loadPattern = /\.load\s*\(/g;
  // const loadMatches = code.match(loadPattern);

  // For now, just detect if there are multiple loads
  return {
    code,
    improved: false, // Not implementing actual transformation yet
  };
}

/**
 * Calculate estimated performance gain from optimizations
 */
function calculatePerformanceGain(originalCode: string, optimizedCode: string): number {
  // Simple heuristic: count reduction in context.sync() calls
  const originalSyncs = (originalCode.match(/context\.sync/g) || []).length;
  const optimizedSyncs = (optimizedCode.match(/context\.sync/g) || []).length;
  
  if (originalSyncs === 0) return 0;
  
  // Each sync call saved is roughly 50-100ms improvement
  const syncReduction = originalSyncs - optimizedSyncs;
  const estimatedGainMs = syncReduction * 75; // Average 75ms per sync
  
  return estimatedGainMs;
}
