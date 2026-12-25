const fs = require('node:fs');
const path = require('node:path');
const flag = path.join(__dirname, '..', 'server', 'data', '.demo-offline');
fs.mkdirSync(path.dirname(flag), { recursive: true });
fs.writeFileSync(flag, 'Offline test enabled');
console.log('Demo sync is paused. Expo is still running. Send a text message on the phone.');
