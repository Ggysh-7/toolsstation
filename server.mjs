import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import * as esbuild from 'esbuild'

const PORT = 1455
const ROOT = resolve('E:/kaifa/toolsstation')
const SRC = join(ROOT, 'src')

const SOURCE_FILES = [
  'types.ts',
  'lib/hooks.ts',
  'components/Sidebar.tsx',
  'components/ToolGrid.tsx',
  'components/ToolWorkspace.tsx',
  'tools/pdf/PdfMergeWorkspace.tsx',
  'tools/pdf/PdfSplitWorkspace.tsx',
  'tools/pdf/PdfEncryptWorkspace.tsx',
  'tools/pdf/PdfToImageWorkspace.tsx',
  'tools/pdf/PdfDecryptWorkspace.tsx',
  'tools/pdf/PdfCompressWorkspace.tsx',
  'tools/doc/WordConvertWorkspace.tsx',
  'tools/doc/OcrWorkspace.tsx',
  'tools/doc/PptxGenWorkspace.tsx',
  'tools/image/ImageCompressWorkspace.tsx',
  'tools/image/ImageConvertWorkspace.tsx',
  'tools/image/ImageColorPickerWorkspace.tsx',
  'tools/image/ImageCropWorkspace.tsx',
  'tools/image/ImageWatermarkWorkspace.tsx',
  'tools/image/ImageBatchWorkspace.tsx',
  'tools/utils/ColorPickerWorkspace.tsx',
  'tools/utils/PasswordGenWorkspace.tsx',
  'tools/utils/TypetestWorkspace.tsx',
  'App.tsx',
  // NOTE: main.tsx intentionally excluded - the HTML handles rendering
]

const CSS_CONTENT = readFileSync(join(ROOT, 'public/styles.css'), 'utf-8')

let bundleCache = null
let bundleTime = 0

async function buildBundle() {
  const now = Date.now()
  if (bundleCache && now - bundleTime < 1000) return bundleCache

  let bundle = ''
  for (const file of SOURCE_FILES) {
    const filePath = join(SRC, file)
    try {
      const content = readFileSync(filePath, 'utf-8')
      const ext = file.split('.').pop()
      const loader = ext === 'tsx' ? 'tsx' : 'ts'
      const result = await esbuild.transform(content, {
        loader,
        target: 'es2020',
        jsx: 'transform',
        sourcemap: false,
        minify: false,
      })
      bundle += result.code + '\n'
    } catch (e) {
      console.error('[compile error] ' + file + ': ' + e.message)
    }
  }

  // Remove all import/export statements
  bundle = bundle.replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*/g, '')
  bundle = bundle.replace(/import\s+["'][^'"]+["'];?\s*/g, '')
  bundle = bundle.replace(/export\s+default\s+/g, '')
  bundle = bundle.replace(/export\s+const\s+/g, 'const ')
  bundle = bundle.replace(/export\s+function\s+/g, 'function ')
  bundle = bundle.replace(/export\s+\{[^}]+\}/g, '')

  // Wrap in IIFE with React and pdf-lib globals
  bundle = '(function() {\n' +
    '  var React = window.React;\n' +
    '  var ReactDOM = window.ReactDOM;\n' +
    '  if (!React || !ReactDOM) { throw new Error("React not loaded"); }\n' +
    '  var createElement = React.createElement;\n' +
    '  var useEffect = React.useEffect;\n' +
    '  var useState = React.useState;\n' +
    '  var useRef = React.useRef;\n' +
    '  var useCallback = React.useCallback;\n' +
    '  var PDFDocument = window.PDFLib?.PDFDocument;\n' +
    '  var rgb = window.PDFLib?.rgb;\n' +
    '  var StandardFonts = window.PDFLib?.StandardFonts;\n' +
    '  if (typeof PDFDocument === "undefined") { console.warn("pdf-lib not loaded, PDF features disabled"); }\n' +
    bundle +
    '\n  window.ToolsApp = App;\n' +
    '})();'

  bundleCache = bundle
  bundleTime = now
  return bundle
}

const server = createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0]

  if (urlPath === '/') {
    const pdfLibCheck = [
      '<script>',
      '  (function() {',
      '    var lib = window.PDFLib;',
      '    if (!lib) { console.log("[ToolsStation] PDFLib not loaded"); return; }',
      '    var keys = Object.keys(lib);',
      '    if (parseInt(sessionStorage.getItem("pdfLibRetry") || "0") >= 1) { console.log("[ToolsStation] pdf-lib already reloaded, skipping"); return; }',
      '    var hasEncrypt = lib.PDFDocument && typeof lib.PDFDocument.prototype.encrypt === "function";',
      '    if (keys.length > 200 && !hasEncrypt) {',
      '      console.log("[ToolsStation] Stale pdf-lib detected (" + keys.length + " keys), reloading...");',
      '      var s = document.createElement("script");',
      '      s.src = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js?v=4";',
      '      s.onload = function() {',
      '        var oldLib = window.PDFLib;',
      '        if (oldLib) delete window.PDFLib;',
      '        sessionStorage.setItem("pdfLibRetry", "1"); console.log("[ToolsStation] pdf-lib reloaded, restarting app...");',
      '        setTimeout(function() { location.reload(); }, 200);',
      '      };',
      '      s.onerror = function() { console.error("[ToolsStation] pdf-lib reload failed"); };',
      '      document.head.appendChild(s);',
      '    } else {',
      '      console.log("[ToolsStation] pdf-lib OK, keys:", keys.length, "hasEncrypt:", hasEncrypt);',
      '    }',
      '  })();',
      '</script>'
    ].join('\n')

    const html = [
      '<!DOCTYPE html>',
      '<html lang="zh-CN">',
      '<head>',
      '  <meta charset="UTF-8" />',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '  <title>Tools Station</title>',
      '  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>T</text></svg>" />',
      '  <script src="https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js" crossorigin></script>',
      '  <script src="/mammoth.browser.min.js"></script>',
      '  <script src="/html2canvas.min.js"></script>',
      '  <script src="/jspdf.umd.min.js"></script>',
      '  <script src="https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js" crossorigin></script>',
      '  <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js?v=3" crossorigin></script>',
      '  <script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js" crossorigin></script>',
      '  <style>' + CSS_CONTENT + '</style>',
      pdfLibCheck,
      '</head>',
      '<body>',
      '  <div id="root"></div>',
      '  <script src="/bundle.js?v=' + Date.now() + '"></script>',
      '  <script>',
      '    window.addEventListener("DOMContentLoaded", function() {',
      '      setTimeout(function() {',
      '        if (window.ToolsApp && window.React && window.ReactDOM) {',
      '          var root = window.ReactDOM.createRoot(document.getElementById("root"));',
      '          root.render(window.React.createElement(window.ToolsApp));',
      '        } else if (!window.ToolsApp) {',
      '          console.error("[ToolsStation] bundle not loaded");',
      '        }',
      '      }, 50);',
      '    });',
      '  </script>',
      '</body>',
      '</html>',
    ].join('\n')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' })
    res.end(html)
    return
  }

  if (urlPath === '/bundle.js') {
    try {
      const bundle = await buildBundle()
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' })
      res.end(bundle)
    } catch (e) {
      console.error('[bundle error]:', e.message)
      res.writeHead(500, { 'Content-Type': 'text/plain' })
      res.end('Error: ' + e.message.split('\n')[0])
    }
    return
  }

  // Serve static files from public/
  if (urlPath !== '/' && !urlPath.startsWith('/bundle.js') && !urlPath.startsWith('/?')) {
    const filePath = join(ROOT, 'public', urlPath.replace(/^\//, ''))
    try {
      const data = readFileSync(filePath)
      const ext = filePath.split('.').pop().toLowerCase()
      const types = { js: 'application/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf' }
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache, no-store, must-revalidate' })
      res.end(data)
      return
    } catch (e) { /* fall through to 404 */ }
  }

  if (urlPath === '/favicon.ico') {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y="90" font-size="90" font-family="sans-serif">T</text></svg>'
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' })
    res.end(svg)
    return
  }

  res.writeHead(404)
  res.end('Not Found')
})

server.listen(PORT, () => {
  console.log('')
  console.log('  Tools Station Dev Server')
  console.log('  Local: http://localhost:' + PORT + '/')
  console.log('  Press Ctrl+C to stop')
  console.log('')
})

