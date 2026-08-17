var fs = require('fs');
var html = fs.readFileSync('E:/kaifa/toolsstation/index.html', 'utf8');
html = html.replace(
  '<script src=\"https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js?v=3\" crossorigin></script>',
  '<script src=\"https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js?v=3\" crossorigin></script>\n  <script src=\"https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js\" crossorigin></script>'
);
fs.writeFileSync('E:/kaifa/toolsstation/index.html', html);
console.log('done', html.includes('tesseract'));
