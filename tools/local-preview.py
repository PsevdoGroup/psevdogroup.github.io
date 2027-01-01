#!/usr/bin/env python3
"""Local-only preview for the static PsevdoGroup site. Python 3.8+."""
import argparse
import functools
import http.server
from pathlib import Path
import webbrowser

def main():
    parser = argparse.ArgumentParser(description="PsevdoGroup local preview")
    parser.add_argument("--port", type=int, default=0, help="Local port; 0 selects a free port")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent / "site"
    if not (root / "index.html").is_file():
        parser.error("Extract the entire preview archive, including the site folder.")
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    with http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(url, flush=True)
        print("Local preview only. Press Ctrl+C to stop.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
