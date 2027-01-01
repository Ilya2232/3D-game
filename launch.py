from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import os, sys, webbrowser

os.chdir(Path(__file__).resolve().parent)
url = "http://127.0.0.1:8021/"
try:
    server = ThreadingHTTPServer(("127.0.0.1", 8021), SimpleHTTPRequestHandler)
except OSError:
    with urlopen(url, timeout=3) as page:
        if page.read() != Path("index.html").read_bytes():
            sys.exit("Port 8021 is busy.")
    webbrowser.open(url)
else:
    with server:
        if "--server-only" not in sys.argv:
            webbrowser.open(url)
        print("Игра запущена. Оставьте это окно открытым на время игры.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
