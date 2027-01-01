import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Requiring electron from plain Node returns the path to the binary.
const electronBinary = require('electron');

const server = await createServer({
  server: { port: 5273, strictPort: true },
});

await server.listen();
const address = server.httpServer?.address();
const port = typeof address === 'object' && address ? address.port : 5273;
const devUrl = `http://localhost:${port}`;
console.log(`[dev] Vite ready at ${devUrl}`);

const child = spawn(electronBinary, ['.', '--dev'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: devUrl },
});

child.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    child.kill();
  });
}
