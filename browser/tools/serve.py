from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class GameServer(ThreadingHTTPServer):
    # Module graphs and sprite sheets arrive in bursts on a cold browser load.
    request_queue_size = 64


class GameHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    handler = partial(GameHandler, directory=str(root))
    with GameServer(("127.0.0.1", 8871), handler) as server:
        print("Flucht: http://localhost:8871/browser/ — Ctrl+C beendet den Server.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
