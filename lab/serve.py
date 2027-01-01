"""Opens the game on this computer: python lab/serve.py [port]
The normal http.server only queues 5 connections, and the game loads many files at once, so some were refused. This one has a longer queue"""

import functools, http.server, pathlib, sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def make(port):
    return Server(
        ("127.0.0.1", port), functools.partial(Handler, directory=str(pathlib.Path(__file__).resolve().parents[1]))
    )


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{port}/demo.html", flush=True)
    make(port).serve_forever()
