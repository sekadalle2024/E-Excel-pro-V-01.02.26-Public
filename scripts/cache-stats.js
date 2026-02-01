/**
 * Script pour afficher les statistiques du cache SQLite
 * Usage: node scripts/cache-stats.js
 */

import { SQLiteCacheService } from '../src/server/services/SQLiteCacheService.js';

async function showCacheStats() {
    console.log('📊 Cache Statistics\n');
    console.log('='.repeat(50));

    try {
        const cache = new SQLiteCacheService();

        // Obtenir les statistiques
        const stats = await cache.getStats();

        console.log('\n📈 General Statistics:');
        console.log(`  Total Entries:    ${stats.totalEntries}`);
        console.log(`  Active Entries:   ${stats.activeEntries}`);
        console.log(`  Expired Entries:  ${stats.expiredEntries}`);
        console.log(`  Total Size:       ${formatBytes(stats.totalSize)}`);
        console.log(`  Connected:        ${stats.connected ? '✅' : '❌'}`);

        // Obtenir les clés par type
        const llmKeys = await cache.keys('llm:*');
        const validationKeys = await cache.keys('validation:*');
        const sessionKeys = await cache.keys('session:*');

        console.log('\n🔑 Keys by Type:');
        console.log(`  LLM Responses:    ${llmKeys.length}`);
        console.log(`  Validations:      ${validationKeys.length}`);
        console.log(`  Sessions:         ${sessionKeys.length}`);

        // Calculer le taux de cache
        const totalRequests = stats.totalEntries;
        const cacheHitRate = totalRequests > 0
            ? ((stats.activeEntries / totalRequests) * 100).toFixed(1)
            : '0.0';

        console.log('\n📊 Cache Performance:');
        console.log(`  Cache Hit Rate:   ${cacheHitRate}%`);
        console.log(`  Efficiency:       ${stats.expiredEntries === 0 ? '✅ Excellent' : '⚠️  Needs cleanup'}`);

        // Ping test
        const pingStart = Date.now();
        await cache.ping();
        const pingDuration = Date.now() - pingStart;

        console.log('\n⚡ Performance:');
        console.log(`  Ping Time:        ${pingDuration}ms`);
        console.log(`  Status:           ${pingDuration < 10 ? '✅ Excellent' : pingDuration < 50 ? '⚠️  Good' : '❌ Slow'}`);

        console.log('\n' + '='.repeat(50));

        await cache.disconnect();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

showCacheStats();
