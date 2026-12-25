"""Set or reset the BioLab administrator password on a hosted server (no web server is started).

    python3 set_admin_password.py
"""
import os
from getpass import getpass
from pathlib import Path

from BioLabAdmin.portal import Portal


def main():
    os.umask(0o077)
    data = Path(os.environ.get("BIOLAB_DATA_DIR", Path.home() / ".biolab-admin"))
    portal = Portal(data, "https://localhost")
    print("Classroom files:", data.resolve())
    while True:
        password = getpass("New admin password (10-256 characters): ")
        if password != getpass("Repeat the password: "):
            print("Those passwords did not match. Try again.")
            continue
        try:
            portal.store.set_password(password)
            break
        except ValueError as e:
            print(e)
    print("Password saved. Reload the web app on the PythonAnywhere Web tab.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nCancelled.")
