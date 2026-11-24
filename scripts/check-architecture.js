const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'src', 'modules', 'catalogs', 'domain');
const forbidden = /\b(@nestjs\/|mongoose|mongodb|http|https|security|passport|express)\b/i;
function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (entry.name.endsWith('.ts')) {
      const source = fs.readFileSync(file, 'utf8');
      if (forbidden.test(source)) throw new Error(`Forbidden framework/infrastructure import in ${file}`);
    }
  }
}
visit(root);
console.log('Architecture dependency check passed');
