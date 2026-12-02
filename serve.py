"""Local preview server for site/ with Vercel-style clean URLs (/give -> give.html).
Draft pages (drafts/, never deployed) are served too, so they can be reviewed locally.

    python serve.py [port]
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SITE = Path(__file__).parent / "site"
DRAFTS = Path(__file__).parent / "drafts"


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if clean not in ("", "/") and "." not in clean.rsplit("/", 1)[-1]:
            for folder in (SITE, DRAFTS):
                candidate = folder / (clean.strip("/") + ".html")
                if candidate.exists():
                    return str(candidate)
        return super().translate_path(path)

    def send_error(self, code, message=None, explain=None):
        page = SITE / "404.html"
        if code == 404 and page.exists():
            body = page.read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    server = ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(SITE)))
    print(f"Serving {SITE} at http://localhost:{port}")
    server.serve_forever()
