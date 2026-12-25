"""WSGI entry point for hosting BioLab (library + admin portal) on PythonAnywhere.

On the PythonAnywhere "Web" tab, open the WSGI configuration file and replace
its contents with the two lines shown in PYTHONANYWHERE.md.

The public address defaults to https://<your-username>.pythonanywhere.com.
Set BIOLAB_ORIGIN (e.g. for EU accounts: https://<you>.eu.pythonanywhere.com)
before importing this module to override it.
"""
import getpass
import os
from pathlib import Path

from BioLabAdmin.portal import Portal

os.umask(0o077)

ORIGIN = os.environ.get("BIOLAB_ORIGIN") or f"https://{getpass.getuser()}.pythonanywhere.com"
DATA = Path(os.environ.get("BIOLAB_DATA_DIR", Path.home() / ".biolab-admin"))

application = Portal(DATA, ORIGIN.rstrip("/").lower())
