const fs = require('node:fs');
const path = require('node:path');
const flag = path.join(__dirname, '..', 'server', 'data', '.demo-offline');
if (fs.existsSync(flag)) fs.unlinkSync(flag);
console.log('Demo sync is active again. The app will retry pending text messages automatically.');
