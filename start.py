"""Local entry point for the BioLab classroom edition (Python 3.10+)."""
import argparse
from getpass import getpass
from pathlib import Path
import os
from socketserver import ThreadingMixIn
from urllib.parse import urlsplit
from wsgiref.simple_server import WSGIServer, WSGIRequestHandler, make_server

from BioLabAdmin.portal import Portal


class LocalServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True
    request_queue_size = 32


class LocalRequest(WSGIRequestHandler):
    def log_message(self, *args):
        pass  # Keep student requests out of terminal logs.


def choose_password(store):
    while True:
        password = getpass("Create your admin password (10–256 characters): ")
        if password != getpass("Repeat the password: "):
            print("Those passwords did not match. Try again.")
            continue
        try:
            store.set_password(password)
            return
        except ValueError as e:
            print(e)


def main():
    parser = argparse.ArgumentParser(description="Run BioLab and the admin portal on this computer.")
    parser.add_argument("--port", default=3000, type=int)
    parser.add_argument("--data", type=Path, default=Path.home()/".biolab-admin")
    parser.add_argument("--reset-password", action="store_true", help="Choose a new administrator password locally.")
    parser.add_argument("--public-origin", help="HTTPS origin of a trusted reverse proxy, for example https://school.example")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Choose a port between 1 and 65535.")
    origin = (args.public_origin or f"http://127.0.0.1:{args.port}").rstrip("/").lower()
    parsed = urlsplit(origin)
    if args.public_origin and (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment):
        parser.error("The public origin must be an HTTPS origin without credentials, a path, query or fragment.")
    if hasattr(os, "umask"):
        os.umask(0o077)
    portal = Portal(args.data, origin)
    print("\nBioLab  |  Dr King Wunna\nClassroom files:", args.data.resolve())
    if args.reset_password or not portal.store.has_admin():
        print("Set your private administrator password. It will be hidden as you type.")
        choose_password(portal.store)
        print("Password saved.")
    with make_server("127.0.0.1", args.port, portal, LocalServer, LocalRequest) as httpd:
        print(f"\nAdministrator  {origin}/admin/\nStudy library  {origin}/\n\nLeave this window open. Press Ctrl+C to stop.",flush=True)
        httpd.serve_forever()

if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nBioLab stopped.")
    except OSError as err:
        raise SystemExit(f"Could not start BioLab. {err}\nIf the port is already in use, try --port 3030.")
