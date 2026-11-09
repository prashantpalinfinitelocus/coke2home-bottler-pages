#!/usr/bin/env python3
"""Serve dist/ locally with the response headers each folder's .htaccess sets in production.

    ./bin-build.sh --dev && python3 bin-serve.py [--port 8080]

Used for local preview and for the DAST scan in CI, so the scan sees what Apache really sends.

Besides the .htaccess headers it mirrors what the shared coke2home environment adds in front of every
page (observed on the live site): a bare "Server: Apache", X-Frame-Options and HSTS. Dotfiles answer 403
(the .htaccess RewriteRule), and anything outside the page folders answers 404, because the site root
belongs to another application.
"""
import argparse
import fnmatch
import http.server
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HEADER = re.compile(r'^\s*Header\s+(?:always\s+)?set\s+(\S+)\s+"(.*)"\s*$')
FILES_MATCH = re.compile(r'<FilesMatch\s+"(.+)">')


def read_rules(htaccess: Path):
    """Return (headers sent on every response, [(extension regex, headers)] from <FilesMatch> blocks)."""
    always, by_file, current = {}, [], None
    for line in htaccess.read_text().splitlines():
        if m := FILES_MATCH.search(line):
            current = (re.compile(m.group(1)), {})
            by_file.append(current)
        elif "</FilesMatch>" in line:
            current = None
        elif m := HEADER.match(line):
            (current[1] if current else always)[m.group(1)] = m.group(2)
    return always, by_file


RULES = {p.parent.name: read_rules(p) for p in (ROOT / "site").glob("*/.htaccess")}

# Added by the hosting layer on every response, outside the .htaccess files.
HOSTING_HEADERS = {
    "X-Frame-Options": "SAMEORIGIN",
    "Strict-Transport-Security": "max-age=31536000",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "Apache"
    sys_version = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "dist"), **kwargs)

    def _refused(self):
        parts = [p for p in self.path.split("?")[0].split("/") if p]
        if any(p.startswith(".") for p in parts):
            return 403
        return None if parts and parts[0] in RULES else 404

    def send_error(self, code, message=None, explain=None):
        # Static files accept GET, HEAD and OPTIONS only. Apache answers anything else with 405, not 501.
        if code == 501:
            code, message = 405, "Method Not Allowed"
        super().send_error(code, message, explain)

    def send_response(self, code, message=None):
        self._status = code
        super().send_response(code, message)

    def do_GET(self):
        code = self._refused()
        self.send_error(code) if code else super().do_GET()

    def do_HEAD(self):
        code = self._refused()
        self.send_error(code) if code else super().do_HEAD()

    def end_headers(self):
        parts = self.path.split("?")[0].strip("/").split("/")
        # Outside the page folders there is no policy of its own; use the strictest page's.
        always, by_file = RULES.get(parts[0]) or RULES["mfgaddress"]
        # The environment sends no-store on everything; the folder rules override it per file type.
        headers = {"Cache-Control": "no-store", **HOSTING_HEADERS, **always}
        for pattern, extra in by_file:
            if pattern.search(self.path.split("?")[0]):
                headers.update(extra)
        if getattr(self, "_status", 200) == 405:
            headers["Allow"] = "GET, HEAD, OPTIONS"
        for name, value in headers.items():
            self.send_header(name, value)
        super().end_headers()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--bind", default="127.0.0.1")
    args = ap.parse_args()
    http.server.ThreadingHTTPServer((args.bind, args.port), Handler).serve_forever()
