#!/usr/bin/env node

/**
 * Clear Redis Cache
 * 
 * Utility script to flush all Redis cache data
 * Useful for development when you need a clean slate
 */

import Redis from 'ioredis';
import { config } from 'dotenv';

// Load environment variables
config();

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

console.log('🗑️  Clearing Redis cache...\n');

const redis = new Redis(REDIS_URL, {
    retryStrategy: (times) => {
        if (times > 3) {
            console.error('❌ Failed to connect to Redis after 3 attempts');
            return null;
        }
        return Math.min(times * 100, 2000);
    },
});

redis.on('connect', async () => {
    try {
        console.log('✅ Connected to Redis');

        // Get current database info
        const dbSize = await redis.dbsize();
        console.log(`📊 Current database size: ${dbSize} keys\n`);

        if (dbSize === 0) {
            console.log('ℹ️  Database is already empty');
            redis.disconnect();
            process.exit(0);
        }

        // Flush all keys
        await redis.flushall();
        console.log('✅ All Redis cache cleared successfully!\n');

        // Verify
        const newDbSize = await redis.dbsize();
        console.log(`📊 New database size: ${newDbSize} keys`);

        redis.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error clearing Redis cache:', error.message);
        redis.disconnect();
        process.exit(1);
    }
});

redis.on('error', (error) => {
    console.error('❌ Redis connection error:', error.message);
    console.error('\n💡 Make sure Redis is running:');
    console.error('   - Docker: npm run docker:up');
    console.error('   - Local: redis-server');
    process.exit(1);
});

// Timeout after 5 seconds
setTimeout(() => {
    console.error('❌ Connection timeout');
    redis.disconnect();
    process.exit(1);
}, 5000);
