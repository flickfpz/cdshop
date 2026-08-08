"""
SpinShop local server — Python 3, zero dependencies.

Usage:
    python3 server.py                        # localhost:3000
    python3 server.py 8080                   # localhost:8080
    python3 server.py 8080 0.0.0.0           # all interfaces, port 8080
    python3 server.py 3000 192.168.1.50      # specific IP, port 3000

Then open:  http://<host>:<port>
"""
import http.server
import socketserver
import sys
import os
import socket

# ── Args ──────────────────────────────────────────────────────────────────────
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
HOST = sys.argv[2]      if len(sys.argv) > 2 else 'localhost'

os.chdir(os.path.dirname(os.path.abspath(__file__)))

# ── Handler ───────────────────────────────────────────────────────────────────
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"  {self.address_string()} → {fmt % args}")

# ── Startup info ──────────────────────────────────────────────────────────────
def local_ip():
    """Best-guess LAN IP for convenience printing."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None

print(f"\n  💿  SpinShop is running!\n")
print(f"  → Local:    http://localhost:{PORT}")

if HOST == '0.0.0.0':
    lan = local_ip()
    if lan:
        print(f"  → Network:  http://{lan}:{PORT}  (other devices on your LAN)")
else:
    print(f"  → Bound to: http://{HOST}:{PORT}")

print(f"\n  Press Ctrl+C to stop.\n")

# ── Serve ─────────────────────────────────────────────────────────────────────
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer((HOST, PORT), Handler) as httpd:
    httpd.serve_forever()
