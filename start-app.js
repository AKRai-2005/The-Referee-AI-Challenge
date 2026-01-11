#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting The Refree - Cloud Service Comparison Tool');
console.log('');

// Start the backend server
console.log('📊 Starting backend server...');
const serverProcess = spawn('node', ['-r', 'ts-node/register', 'server/index.ts'], {
  stdio: 'inherit',
  cwd: process.cwd(),
  env: { ...process.env, NODE_ENV: 'development' }
});

// Wait a moment for server to start
setTimeout(() => {
  console.log('');
  console.log('🎨 Starting frontend development server...');
  
  // Start the frontend
  const frontendProcess = spawn('npm', ['start'], {
    stdio: 'inherit',
    cwd: process.cwd(),
    shell: true
  });

  // Handle process cleanup
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down servers...');
    serverProcess.kill('SIGINT');
    frontendProcess.kill('SIGINT');
    process.exit(0);
  });

  frontendProcess.on('error', (err) => {
    console.error('Frontend process error:', err);
  });

}, 2000);

serverProcess.on('error', (err) => {
  console.error('Server process error:', err);
});

console.log('');
console.log('📝 Application will be available at:');
console.log('   Frontend: http://localhost:3000');
console.log('   Backend:  http://localhost:3001');
console.log('');
console.log('Press Ctrl+C to stop both servers');