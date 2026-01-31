#!/usr/bin/env node

/**
 * Generate Self-Signed SSL Certificates for Development
 * 
 * Creates localhost certificates for HTTPS development server
 * Certificates are valid for 365 days
 */

import { execSync } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const certsDir = join(rootDir, 'certs');

console.log('🔐 Generating self-signed SSL certificates for development...\n');

// Create certs directory if it doesn't exist
if (!existsSync(certsDir)) {
    mkdirSync(certsDir, { recursive: true });
    console.log('✅ Created certs directory');
}

// Check if certificates already exist
const certPath = join(certsDir, 'localhost.pem');
const keyPath = join(certsDir, 'localhost-key.pem');

if (existsSync(certPath) && existsSync(keyPath)) {
    console.log('⚠️  Certificates already exist. Delete them first if you want to regenerate.');
    console.log(`   Certificate: ${certPath}`);
    console.log(`   Key: ${keyPath}`);
    process.exit(0);
}

try {
    // Generate private key and certificate using OpenSSL
    const opensslCommand = `openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 365 ` +
        `-keyout "${keyPath}" -out "${certPath}" ` +
        `-subj "/C=US/ST=State/L=City/O=Development/CN=localhost" ` +
        `-addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1"`;

    console.log('🔨 Generating certificates with OpenSSL...');
    execSync(opensslCommand, { stdio: 'inherit' });

    console.log('\n✅ Certificates generated successfully!\n');
    console.log('📁 Certificate files:');
    console.log(`   Certificate: ${certPath}`);
    console.log(`   Private Key: ${keyPath}\n`);

    console.log('📝 Next steps:');
    console.log('   1. Trust the certificate in your system:');
    console.log('      - Windows: Double-click localhost.pem → Install Certificate → Local Machine → Trusted Root');
    console.log('      - macOS: sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certs/localhost.pem');
    console.log('      - Linux: sudo cp certs/localhost.pem /usr/local/share/ca-certificates/localhost.crt && sudo update-ca-certificates');
    console.log('   2. Restart your browser');
    console.log('   3. Run: npm run dev\n');

    console.log('⚠️  Note: These certificates are for development only. Never use in production!');

} catch (error) {
    console.error('\n❌ Failed to generate certificates:', error.message);
    console.error('\n💡 Make sure OpenSSL is installed:');
    console.error('   - Windows: Install Git for Windows (includes OpenSSL) or download from https://slproweb.com/products/Win32OpenSSL.html');
    console.error('   - macOS: OpenSSL is pre-installed');
    console.error('   - Linux: sudo apt-get install openssl (Debian/Ubuntu) or sudo yum install openssl (RHEL/CentOS)');
    process.exit(1);
}
