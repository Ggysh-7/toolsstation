var fs = require('fs');
var c = fs.readFileSync('E:/kaifa/toolsstation/src/components/ToolWorkspace.tsx', 'utf8');
c = c.replace(
  "import WordConvertWorkspace from '../tools/doc/WordConvertWorkspace'",
  "import WordConvertWorkspace from '../tools/doc/WordConvertWorkspace'\nimport OcrWorkspace from '../tools/doc/OcrWorkspace'"
);
c = c.replace(
  "  'doc-convert':    WordConvertWorkspace,",
  "  'doc-convert':    WordConvertWorkspace,\n  'doc-ocr':        OcrWorkspace,"
);
fs.writeFileSync('E:/kaifa/toolsstation/src/components/ToolWorkspace.tsx', c);
console.log('done', c.includes('OcrWorkspace'));
