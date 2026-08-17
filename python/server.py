"""
工具站后端服务器
本地运行，处理文件操作 API
"""
import os
import sys
import json
import tempfile
import shutil
from pathlib import Path
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import threading

# Add the python path
PYTHON_DIR = Path(__file__).parent
sys.path.insert(0, str(PYTHON_DIR))

# Try to use pypdfium2 for PDF operations
try:
    import pypdfium2 as pdfium
    HAS_PDFIUM = True
except ImportError:
    HAS_PDFIUM = False

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

import cryptography
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64

try:
    import pypdf
    HAS_PYPDF = True
except ImportError:
    HAS_PYPDF = False

class ToolHandler(BaseHTTPRequestHandler):
    """Handle API requests"""

    def log_message(self, format, *args):
        pass  # Suppress default logging

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def send_error_json(self, message, status=400):
        self.send_json({'error': message}, status)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == '/api/health':
            self.send_json({'status': 'ok', 'python_version': sys.version})
        elif path == '/api/tools':
            from types import TOOLS
            self.send_json({'tools': TOOLS})
        else:
            self.send_error_json('Not found', 404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length) if content_length > 0 else b''

        try:
            data = json.loads(body) if body else {}
        except json.JSONDecodeError:
            self.send_error_json('Invalid JSON')
            return

        if path == '/api/pdf/merge':
            self.handle_pdf_merge(data)
        elif path == '/api/pdf/split':
            self.handle_pdf_split(data)
        elif path == '/api/pdf/encrypt':
            self.handle_pdf_encrypt(data)
        elif path == '/api/pdf/decrypt':
            self.handle_pdf_decrypt(data)
        elif path == '/api/pdf/to-image':
            self.handle_pdf_to_image(data)
        elif path == '/api/image/compress':
            self.handle_image_compress(data)
        elif path == '/api/image/convert':
            self.handle_image_convert(data)
        else:
            self.send_error_json('Not found', 404)

    # ---- PDF Handlers ----
    def handle_pdf_merge(self, data):
        if not HAS_PDFIUM:
            self.send_error_json('pypdfium2 not available')
            return

        # In a real app, files would be uploaded; here we return a stub
        # For now, demonstrate the API structure
        self.send_json({
            'status': 'ok',
            'message': 'PDF merge API ready (placeholder - files need to be uploaded)',
            'notes': 'Files are processed locally via pypdfium2'
        })

    def handle_pdf_split(self, data):
        self.send_json({'status': 'ok', 'message': 'PDF split API ready'})

    def handle_pdf_encrypt(self, data):
        self.send_json({'status': 'ok', 'message': 'PDF encrypt API ready'})

    def handle_pdf_decrypt(self, data):
        self.send_json({'status': 'ok', 'message': 'PDF decrypt API ready'})

    def handle_pdf_to_image(self, data):
        self.send_json({'status': 'ok', 'message': 'PDF to image API ready'})

    # ---- Image Handlers ----
    def handle_image_compress(self, data):
        self.send_json({'status': 'ok', 'message': 'Image compress API ready'})

    def handle_image_convert(self, data):
        self.send_json({'status': 'ok', 'message': 'Image convert API ready'})


def run_server(port=8765):
    server = HTTPServer(('127.0.0.1', port), ToolHandler)
    print(f'Python backend running on http://127.0.0.1:{port}')
    server.serve_forever()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    run_server(port)
