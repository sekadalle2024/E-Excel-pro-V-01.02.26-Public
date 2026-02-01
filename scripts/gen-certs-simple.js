import selfsigned from 'selfsigned';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const certsDir = 'certs';
if (!existsSync(certsDir)) mkdirSync(certsDir);

const attrs = [{ name: 'commonName', value: 'localhost' }];
const opts = { days: 365, algorithm: 'sha256', extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }, { type: 7, ip: '127.0.0.1' }] }] };
const pems = selfsigned.generate(attrs, opts);

writeFileSync(join(certsDir, 'localhost.pem'), pems.cert);
writeFileSync(join(certsDir, 'localhost-key.pem'), pems.private);

console.log('✅ Certificates generated in certs/');
console.log('   - localhost.pem');
console.log('   - localhost-key.pem');

