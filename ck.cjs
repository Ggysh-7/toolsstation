const http = require('http');
http.get('http://localhost:1455/src/tools/doc/PptxGenWorkspace.tsx', r => {
  let d = '';
  r.on('data', c => d += c);
  r.on('end', () => {
    const idx = d.indexOf('PptxGenjs');
    console.log('has PptxGenjs:', idx >= 0);
    if (idx >= 0) console.log('context:', JSON.stringify(d.slice(idx-50, idx+100)));
  });
});
