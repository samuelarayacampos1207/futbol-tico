"""
Abre el sitio en esta computadora, tal como se vería publicado:  py ver.py
Para cerrarlo, Ctrl+C. Con `py ver.py --sin-abrir 8200` usa otro puerto y no abre el navegador.
"""

import gzip
import http.server
import sys
import webbrowser
from pathlib import Path

RAIZ = Path(__file__).parent


class Sitio(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".ics": "text/calendar", ".svg": "image/svg+xml", ".json": "application/json"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RAIZ), **k)

    def log_message(self, *a):
        pass

    def do_GET(self):
        ruta, estado = Path(self.translate_path(self.path)), 200
        if ruta.is_dir():
            camino = self.path.split("?")[0]
            if not camino.endswith("/"):
                self.send_response(308)
                self.send_header("Location", camino + "/" + self.path[len(camino):])
                self.send_header("Content-Length", "0")
                return self.end_headers()
            ruta /= "index.html"
        if not ruta.is_file() or ".git" in ruta.parts:  # como Cloudflare: la página 404 del sitio
            ruta, estado = RAIZ / ("en/404.html" if self.path.startswith("/en/") else "404.html"), 404
        datos, tipo = ruta.read_bytes(), self.guess_type(str(ruta))
        self.send_response(estado)
        self.send_header("Content-Type", tipo + ("; charset=utf-8" if tipo.startswith("text") or "json" in tipo or "javascript" in tipo else ""))
        self.send_header("Cache-Control", "no-cache")
        if "gzip" in self.headers.get("Accept-Encoding", "") and ruta.suffix in (".html", ".js", ".css", ".json", ".svg"):
            datos = gzip.compress(datos, 5)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        try:
            self.wfile.write(datos)
        except ConnectionError:
            pass


class Servidor(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # en Windows, True dejaría dos servidores en el mismo puerto
    request_queue_size = 128  # con el 5 de fábrica rechaza pedidos cuando se abren varias páginas a la vez

    def handle_error(self, *a):
        pass


if __name__ == "__main__":
    puerto = next((int(x) for x in sys.argv[1:] if x.isdigit()), 8125)
    for p in range(puerto, puerto + 20):
        try:
            servidor = Servidor(("127.0.0.1", p), Sitio)
            break
        except OSError:
            continue
    else:
        sys.exit("No hay un puerto libre. Cierra otras ventanas que tengan el sitio abierto.")
    print(f"El sitio está en http://localhost:{p}/  (Ctrl+C para cerrar)", flush=True)
    if "--sin-abrir" not in sys.argv:
        webbrowser.open(f"http://localhost:{p}/")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
