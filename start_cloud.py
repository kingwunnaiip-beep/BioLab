
import os
from pathlib import Path
from wsgiref.simple_server import make_server
from BioLabAdmin.portal import Portal
from start import LocalServer, LocalRequest


def main():
    port = int(os.environ.get("PORT", "10000"))

    origin = os.environ["RENDER_EXTERNAL_URL"].rstrip("/")

    password = os.environ["BIOLAB_ADMIN_PASSWORD"]

    os.umask(0o077)

    data_dir = Path(
        os.environ.get("BIOLAB_DATA_DIR", "/tmp/biolab")
    )

    portal = Portal(data_dir, origin)

    if not portal.store.has_admin():
        portal.store.set_password(password)

    with make_server(
        "0.0.0.0",
        port,
        portal,
        LocalServer,
        LocalRequest
    ) as server:
        print(f"BioLab running at {origin}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
