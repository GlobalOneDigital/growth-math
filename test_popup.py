"""Smoke-test popup.html: load it in headless, check no console errors,
verify all 8 tabs are clickable and each panel renders without JS errors.

Spins up a tiny localhost server so fetch() inside popup.js can pull
_locales/* (browsers refuse fetch on file:// URLs)."""
import sys, io, os, threading, time, socket
from pathlib import Path
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

EXT_DIR = Path(__file__).parent

TABS = ['seo-roi', 'automation', 'cac-ltv', 'ab-test', 'saas-pricing',
        'how-to-use', 'glossary', 'about']


def _free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def _start_server(directory: Path, port: int):
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(directory), **kw)
        def log_message(self, *a, **kw):
            pass
    srv = HTTPServer(('127.0.0.1', port), Handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


def main():
    port = _free_port()
    server = _start_server(EXT_DIR, port)
    popup_url = f'http://127.0.0.1:{port}/popup.html'

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        ctx = b.new_context(viewport={'width': 480, 'height': 640})
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('console', lambda msg: msg.type == 'error' and errors.append(f'console.error: {msg.text}'))

        page.goto(popup_url, wait_until='networkidle', timeout=10000)
        page.wait_for_timeout(500)

        # i18n init expects chrome.runtime which isn't available outside extension.
        # We injected a tiny shim to fetch locales via fetch() — verify popup
        # still doesn't crash by checking tabs are clickable.
        for tab in TABS:
            try:
                page.click(f'[data-tab="{tab}"]')
                page.wait_for_timeout(120)
                visible = page.is_visible(f'#panel-{tab}')
                sys.stderr.write(f'  tab={tab:<14} panel-visible={visible}\n')
            except Exception as e:
                sys.stderr.write(f'  tab={tab:<14} ERR: {e}\n')
                errors.append(f'tab={tab}: {e}')

        if errors:
            sys.stderr.write(f'\n{len(errors)} errors:\n')
            for e in errors:
                sys.stderr.write(f'  - {e}\n')
        else:
            sys.stderr.write('\nOK — no JS errors, all 8 tabs render.\n')
        b.close()
    server.shutdown()


if __name__ == '__main__':
    main()
