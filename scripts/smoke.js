const http = require('node:http');
const port = Number(process.env.PORT || 3000);
const request = http.get({ hostname: '127.0.0.1', port, path: '/health', timeout: 2000 }, response => {
  let body = '';
  response.on('data', chunk => body += chunk);
  response.on('end', () => {
    if (response.statusCode !== 200 || !body.includes('"status":"ok"')) process.exitCode = 1;
    else console.log('Smoke test passed');
  });
});
request.on('error', error => { console.error(error.message); process.exitCode = 1; });
