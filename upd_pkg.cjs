const fs = require('fs');
const pkg = fs.readFileSync('E:/kaifa/toolsstation/package.json', 'utf8');
const updated = pkg.replace('"dev": "node server.mjs"', '"dev": "vite"');
fs.writeFileSync('E:/kaifa/toolsstation/package.json', updated);
console.log('done', updated.includes('"dev": "vite"'));
