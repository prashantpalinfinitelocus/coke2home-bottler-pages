#!/usr/bin/env python3
"""Serve dist/ locally with the response headers each folder's .htaccess sets in production.

    ./bin-build.sh --dev && python3 bin-serve.py [--port 8080]

Used for local preview and for the DAST scan in CI, so the scan sees what Apache really sends.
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


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "dist"), **kwargs)

    def end_headers(self):
        parts = self.path.split("?")[0].strip("/").split("/")
        always, by_file = RULES.get(parts[0], ({}, []))
        # The environment sends no-store on everything; the folder rules override it per file type.
        headers = {"Cache-Control": "no-store", **always}
        for pattern, extra in by_file:
            if pattern.search(self.path.split("?")[0]):
                headers.update(extra)
        for name, value in headers.items():
            self.send_header(name, value)
        super().end_headers()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--bind", default="127.0.0.1")
    args = ap.parse_args()
    http.server.ThreadingHTTPServer((args.bind, args.port), Handler).serve_forever()
