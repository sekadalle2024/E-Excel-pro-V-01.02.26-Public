#!/usr/bin/env node

/**
 * View Application Logs
 * 
 * Utility script to view logs from all services
 * Supports filtering by service and log level
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

const args = process.argv.slice(2);
const service = args[0] || 'all';
const follow = args.includes('--follow') || args.includes('-f');

console.log('📋 Viewing application logs...\n');

// Check if running in Docker
const isDocker = existsSync(join(rootDir, 'docker-compose.yml'));

if (isDocker && service !== 'local') {
    // View Docker logs
    console.log(`🐳 Viewing Docker logs for: ${service}\n`);

    try {
        const followFlag = follow ? '-f' : '';
        const serviceFilter = service === 'all' ? '' : service;

        const command = `docker-compose logs ${followFlag} ${serviceFilter}`;
        execSync(command, { stdio: 'inherit', cwd: rootDir });
    } catch (error) {
        console.error('❌ Failed to view Docker logs:', error.message);
        console.error('\n💡 Make sure Docker Compose is running:');
        console.error('   npm run docker:up');
        process.exit(1);
    }
} else {
    // View local log files
    console.log('📁 Viewing local log files\n');

    const logsDir = join(rootDir, 'logs');

    if (!existsSync(logsDir)) {
        console.error('❌ Logs directory not found:', logsDir);
        console.error('\n💡 Start the application first to generate logs:');
        console.error('   npm run dev');
        process.exit(1);
    }

    const logFiles = {
        combined: join(logsDir, 'combined.log'),
        error: join(logsDir, 'error.log'),
    };

    const targetLog = service === 'error' ? logFiles.error : logFiles.combined;

    if (!existsSync(targetLog)) {
        console.error('❌ Log file not found:', targetLog);
        process.exit(1);
    }

    console.log(`📄 Log file: ${targetLog}\n`);

    try {
        if (follow) {
            // Follow log file in real-time
            const command = process.platform === 'win32'
                ? `powershell -Command "Get-Content '${targetLog}' -Wait -Tail 50"`
                : `tail -f -n 50 "${targetLog}"`;

            execSync(command, { stdio: 'inherit' });
        } else {
            // Display last 100 lines
            const command = process.platform === 'win32'
                ? `powershell -Command "Get-Content '${targetLog}' -Tail 100"`
                : `tail -n 100 "${targetLog}"`;

            execSync(command, { stdio: 'inherit' });
        }
    } catch (error) {
        console.error('❌ Failed to view logs:', error.message);
        process.exit(1);
    }
}

console.log('\n💡 Usage:');
console.log('   npm run logs              # View all logs');
console.log('   npm run logs frontend     # View frontend logs (Docker)');
console.log('   npm run logs backend      # View backend logs (Docker)');
console.log('   npm run logs redis        # View Redis logs (Docker)');
console.log('   npm run logs error        # View error logs only (local)');
console.log('   npm run logs -- --follow  # Follow logs in real-time');
