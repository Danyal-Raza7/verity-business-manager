const { spawn } = require('child_process');

console.log('Starting Next.js with "next start" via server.js wrapper...');

// Use npx to ensure we find the next binary
const next = spawn('npx', ['next', 'start', '-p', '3000'], {
  stdio: 'inherit',
  shell: true
});

next.on('close', (code) => {
  process.exit(code);
});

next.on('error', (err) => {
  console.error('Failed to start Next.js:', err);
  process.exit(1);
});
