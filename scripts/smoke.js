const http = require('node:http');
const port = Number(process.env.PORT || 3000);
const prefix = (process.env.MICROSERVICE_PREFIX || '').replace(/^\/+|\/+$/g, '');
const version = (process.env.MICROSERVICE_VERSION || '1').replace(/^v/, '').replace(/^\/+|\/+$/g, '');
const path = `/${[prefix, `v${version}`, 'health'].filter(Boolean).join('/')}`;
const request = http.get({ hostname: '127.0.0.1', port, path, timeout: 2000 }, response => {
  let body = '';
  response.on('data', chunk => body += chunk);
  response.on('end', () => {
    if (response.statusCode !== 200 || !body.includes('"Ok"')) process.exitCode = 1;
    else console.log('Smoke test passed');
  });
});
request.on('error', error => { console.error(error.message); process.exitCode = 1; });
