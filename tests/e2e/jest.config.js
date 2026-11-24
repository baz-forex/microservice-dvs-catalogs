const path = require('node:path');
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'],
  globals: { 'ts-jest': { tsconfig: path.join(__dirname, '../../tsconfig.json') } }
};
