const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const { createSyncServer } = require('../server');
const port = Number(process.env.PORT || 3001);
const token = process.env.KOMMENT_SYNC_TOKEN || randomBytes(32).toString('hex');
const server = createSyncServer({ token });
server.on('error', error => { console.error('Could not start demo sync:', error.message); process.exitCode = 1; });
server.listen(port, '0.0.0.0', () => {
  console.log('komment demo sync listening on port ' + port);
  const cli = path.join(__dirname, '..', 'node_modules', 'expo', 'bin', 'cli');
  const expo = spawn(process.execPath, [cli, 'start', '--go', '--web', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, EXPO_PUBLIC_KOMMENT_SYNC: '1', EXPO_PUBLIC_KOMMENT_API_PORT: String(port),
      EXPO_PUBLIC_KOMMENT_SYNC_TOKEN: token },
  });
  expo.on('exit', code => { server.close(); process.exitCode = code || 0; });
  process.on('SIGINT', () => { expo.kill(); server.close(); });
  process.on('SIGTERM', () => { expo.kill(); server.close(); });
});
