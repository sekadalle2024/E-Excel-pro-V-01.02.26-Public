/**
 * Script pour nettoyer le cache SQLite
 * Usage: 
 *   node scripts/clear-cache.js           # Nettoyer tout
 *   node scripts/clear-cache.js llm       # Nettoyer seulement les réponses LLM
 *   node scripts/clear-cache.js validation # Nettoyer seulement les validations
 *   node scripts/clear-cache.js session   # Nettoyer seulement les sessions
 */

import { SQLiteCacheService } from '../src/server/services/SQLiteCacheService.js';

async function clearCache() {
    const type = process.argv[2];

    console.log('🧹 Cache Cleanup\n');
    console.log('='.repeat(50));

    try {
        const cache = new SQLiteCacheService();

        // Obtenir les stats avant
        const statsBefore = await cache.getStats();
        console.log(`\n📊 Before: ${statsBefore.totalEntries} entries`);

        let cleared = 0;

        if (!type || type === 'all') {
            console.log('\n🗑️  Clearing all cache...');
            await cache.clearAll();
            cleared = statsBefore.totalEntries;
        } else if (type === 'llm') {
            console.log('\n🗑️  Clearing LLM responses...');
            cleared = await cache.clearPattern('llm:*');
        } else if (type === 'validation') {
            console.log('\n🗑️  Clearing validation results...');
            cleared = await cache.clearPattern('validation:*');
        } else if (type === 'session') {
            console.log('\n🗑️  Clearing sessions...');
            cleared = await cache.clearPattern('session:*');
        } else {
            console.error(`\n❌ Unknown type: ${type}`);
            console.log('\nUsage:');
            console.log('  node scripts/clear-cache.js [all|llm|validation|session]');
            process.exit(1);
        }

        // Obtenir les stats après
        const statsAfter = await cache.getStats();
        console.log(`\n✅ Cleared ${cleared} entries`);
        console.log(`📊 After: ${statsAfter.totalEntries} entries remaining`);

        console.log('\n' + '='.repeat(50));

        await cache.disconnect();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

clearCache();
