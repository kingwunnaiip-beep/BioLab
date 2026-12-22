"""SQLite storage for the BioLab portal. No account exists until setup."""

import hashlib
import hmac
import re
import secrets
import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path


SESSION_SECONDS = 8 * 60 * 60
_LOGIN = re.compile(r"[A-Za-z0-9_.-]{1,40}")
_TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _text(value, label, limit, required=True):
    if not isinstance(value, str):
        raise ValueError(f"{label} must be text.")
    value = value.strip()
    if required and not value:
        raise ValueError(f"{label} is required.")
    if len(value) > limit:
        raise ValueError(f"{label} must be at most {limit} characters.")
    if "\x00" in value or not _valid_utf8(value):
        raise ValueError(f"{label} contains invalid characters.")
    return value


def _valid_utf8(text):
    try:
        text.encode("utf-8")
        return True
    except UnicodeEncodeError:
        return False


def _integer(value, label, maximum, minimum=0):
    if type(value) is not int or not minimum <= value <= maximum:
        raise ValueError(f"{label} must be a whole number from {minimum} to {maximum}.")
    return value


def _credential(password, salt=None):
    if salt is None:
        salt = secrets.token_bytes(16)
    return salt + hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 600_000)


def _token_hash(kind, token):
    if kind not in ("admin", "student") or not isinstance(token, str) or not _TOKEN.fullmatch(token):
        return None
    return hashlib.sha256((kind + ":" + token).encode("ascii")).digest()


class Store:
    def __init__(self, db_path, catalog):
        self._catalog = {item["id"]: dict(item) for item in catalog}
        if str(db_path) != ":memory:":
            path = Path(db_path)
            path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            try:
                path.touch(mode=0o600, exist_ok=False)
            except FileExistsError:
                pass

        self._lock = threading.Lock()
        self._db = sqlite3.connect(db_path, timeout=10, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._db.executescript("""
            PRAGMA foreign_keys = ON;
            CREATE TABLE IF NOT EXISTS admin (
                id INTEGER PRIMARY KEY CHECK (id=1), credential BLOB NOT NULL
            );
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY, login TEXT COLLATE NOCASE NOT NULL UNIQUE,
                name TEXT NOT NULL, group_name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
                created TEXT NOT NULL, credential BLOB NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                digest BLOB PRIMARY KEY, student_id INTEGER REFERENCES students(id),
                expiry INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expiry);
            CREATE TABLE IF NOT EXISTS chapters (
                id INTEGER PRIMARY KEY, title TEXT, visible INTEGER NOT NULL DEFAULT 1
            );
            CREATE TABLE IF NOT EXISTS notice (
                id INTEGER PRIMARY KEY CHECK (id=1), text TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS progress (
                student_id INTEGER NOT NULL REFERENCES students(id), chapter INTEGER NOT NULL,
                attempted INTEGER NOT NULL, correct INTEGER NOT NULL, lessons INTEGER NOT NULL,
                xp INTEGER NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(student_id, chapter)
            );
        """)

    @contextmanager
    def _transaction(self, write=False):
        # Serialize use of this connection and reserve writes before reading old values.
        with self._lock, self._db as db:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db

    def close(self):
        with self._lock:
            self._db.close()

    def has_admin(self):
        with self._transaction() as db:
            return db.execute("SELECT 1 FROM admin").fetchone() is not None

    def set_password(self, password):
        if not isinstance(password, str) or not 10 <= len(password) <= 256 or not _valid_utf8(password):
            raise ValueError("Use a password of 10 to 256 characters.")
        credential = _credential(password)
        with self._transaction(write=True) as db:
            db.execute("INSERT OR REPLACE INTO admin VALUES(1, ?)", (credential,))
            db.execute("DELETE FROM sessions WHERE student_id IS NULL")

    def authenticate(self, kind, login, password):
        if not isinstance(password, str) or not 1 <= len(password) <= 256 or not _valid_utf8(password):
            return None
        if kind == "admin":
            query = "SELECT NULL AS id, credential FROM admin"
            args = ()
        elif kind == "student" and isinstance(login, str) and _LOGIN.fullmatch(login.strip()):
            query = "SELECT id, credential FROM students WHERE login=? AND active=1"
            args = (login.strip(),)
        else:
            return None

        with self._transaction() as db:
            row = db.execute(query, args).fetchone()
        # Spend the same password hashing work on unknown and inactive accounts.
        # Run it outside the lock so other requests can still read the library.
        stored = row["credential"] if row else secrets.token_bytes(48)
        if not hmac.compare_digest(stored, _credential(password, stored[:16])) or row is None:
            return None

        with self._transaction(write=True) as db:
            # A reset or suspension may have happened while hashing.
            current = db.execute(query, args).fetchone()
            if not current or not hmac.compare_digest(stored, current["credential"]):
                return None
            token = secrets.token_urlsafe(32)
            now = int(time.time())
            db.execute("DELETE FROM sessions WHERE expiry<=?", (now,))
            db.execute("INSERT INTO sessions VALUES(?, ?, ?)",
                       (_token_hash(kind, token), current["id"], now + SESSION_SECONDS))
            return token

    def session(self, kind, token):
        digest = _token_hash(kind, token)
        if digest is None:
            return None
        with self._transaction() as db:
            row = db.execute("""
                SELECT s.student_id, p.login, p.name, p.group_name, p.active
                FROM sessions s LEFT JOIN students p ON p.id=s.student_id
                WHERE s.digest=? AND s.expiry>?
            """, (digest, int(time.time()))).fetchone()
            if row is None:
                return None
            if kind == "admin" and row["student_id"] is None:
                return {"kind": "admin"}
            if kind == "student" and row["active"]:
                return {"kind": "student", "id": row["student_id"], "login": row["login"],
                        "name": row["name"], "group": row["group_name"]}
            return None

    def logout(self, kind, token):
        digest = _token_hash(kind, token)
        if digest is not None:
            with self._transaction(write=True) as db:
                db.execute("DELETE FROM sessions WHERE digest=?", (digest,))

    def create_student(self, name, login, group=""):
        name = _text(name, "Name", 100)
        login = _text(login, "Login", 40)
        if not _LOGIN.fullmatch(login):
            raise ValueError("Use letters A–Z, digits, dots, underscores or hyphens for the login.")
        group = _text(group, "Group", 80, required=False)
        code = secrets.token_urlsafe(15)
        credential = _credential(code)
        with self._transaction(write=True) as db:
            if db.execute("SELECT 1 FROM students WHERE login=?", (login,)).fetchone():
                raise ValueError("That student login is already in use.")
            result = db.execute("""
                INSERT INTO students(name, login, group_name, created, credential)
                VALUES(?, ?, ?, ?, ?)
            """, (name, login, group, _now(), credential))
            return {"id": result.lastrowid, "code": code}

    def update_student(self, id, changes):
        _integer(id, "Student ID", 2**63 - 1, 1)
        if not isinstance(changes, dict) or not changes:
            raise ValueError("Choose a student setting to change.")
        code = None
        if set(changes) == {"resetCode"} and changes["resetCode"] is True:
            code = secrets.token_urlsafe(15)
        elif changes.keys() - {"name", "group", "active"}:
            raise ValueError("Only the name, group and active status can be edited.")
        name = _text(changes["name"], "Name", 100) if "name" in changes else None
        group = _text(changes["group"], "Group", 80, required=False) if "group" in changes else None
        if "active" in changes and type(changes["active"]) is not bool:
            raise ValueError("Active status must be true or false.")
        active = changes.get("active")
        credential = _credential(code) if code else None
        with self._transaction(write=True) as db:
            result = db.execute("""
                UPDATE students SET name=COALESCE(?,name), group_name=COALESCE(?,group_name),
                    active=COALESCE(?,active), credential=COALESCE(?,credential) WHERE id=?
            """, (name, group, active, credential, id))
            if not result.rowcount:
                raise ValueError("Student not found.")
            if code or active is False:
                db.execute("DELETE FROM sessions WHERE student_id=?", (id,))
        return {"code": code} if code else {}

    def _chapter(self, id):
        if type(id) is not int or id not in self._catalog:
            raise ValueError("Chapter not found.")
        return self._catalog[id]

    def update_chapter(self, id, changes):
        self._chapter(id)
        if not isinstance(changes, dict) or not changes or changes.keys() - {"title", "visible"}:
            raise ValueError("Choose a chapter title or visibility to change.")
        title = _text(changes["title"], "Title", 120) if "title" in changes else None
        if "visible" in changes and type(changes["visible"]) is not bool:
            raise ValueError("Visibility must be true or false.")
        with self._transaction(write=True) as db:
            db.execute("INSERT OR IGNORE INTO chapters(id) VALUES(?)", (id,))
            db.execute("""
                UPDATE chapters SET title=COALESCE(?,title), visible=COALESCE(?,visible) WHERE id=?
            """, (title, changes.get("visible"), id))

    def set_notice(self, text):
        text = _text(text, "Notice", 1000, required=False)
        with self._transaction(write=True) as db:
            db.execute("INSERT OR REPLACE INTO notice VALUES(1, ?)", (text,))

    def _public(self, db):
        chapters = {key: dict(item, visible=True) for key, item in self._catalog.items()}
        for row in db.execute("SELECT id, title, visible FROM chapters"):
            if row["id"] in chapters:
                item = chapters[row["id"]]
                item["title"] = row["title"] or item["title"]
                item["visible"] = bool(row["visible"])
        notice = db.execute("SELECT text FROM notice").fetchone()
        return {"chapters": list(chapters.values()), "notice": notice["text"] if notice else ""}

    def public(self):
        with self._transaction() as db:
            return self._public(db)

    def dashboard(self):
        with self._transaction() as db:
            result = self._public(db)
            students = {}
            for row in db.execute("""
                SELECT id, login, name, group_name AS "group", active, created FROM students
                ORDER BY name COLLATE NOCASE, id
            """):
                students[row["id"]] = dict(row, active=bool(row["active"]), progress=[])
            for row in db.execute("""
                SELECT student_id, chapter, attempted, correct, lessons, xp, updated
                FROM progress ORDER BY student_id, chapter
            """):
                item = dict(row)
                students[item.pop("student_id")]["progress"].append(item)
            result["students"] = list(students.values())
            return result

    def update_progress(self, student_id, chapter, body):
        _integer(student_id, "Student ID", 2**63 - 1, 1)
        item = self._chapter(chapter)
        if not isinstance(body, dict) or set(body) != {"attempted", "correct", "lessons", "xp"}:
            raise ValueError("Send only the four progress totals.")
        attempted = _integer(body["attempted"], "Attempted questions", item["total"])
        correct = _integer(body["correct"], "Correct answers", attempted)
        lessons = _integer(body["lessons"], "Lessons", item["lessons"])
        xp = _integer(body["xp"], "XP", 2**31 - 1)
        with self._transaction(write=True) as db:
            if not db.execute("SELECT 1 FROM students WHERE id=? AND active=1", (student_id,)).fetchone():
                raise ValueError("This student account is unavailable.")
            if db.execute("SELECT 1 FROM chapters WHERE id=? AND visible=0", (chapter,)).fetchone():
                raise ValueError("This chapter is hidden.")
            if not attempted and not lessons and not xp:
                return

            # Fresh browsers can have less local history. Retain earned XP and
            # studied lessons, but allow a new attempt to change correctness.
            old = db.execute("""
                SELECT attempted, correct, lessons, xp FROM progress WHERE student_id=? AND chapter=?
            """, (student_id, chapter)).fetchone()
            if old:
                if attempted < old["attempted"]:
                    return
                if attempted == old["attempted"] and xp < old["xp"]:
                    correct = old["correct"]
                lessons = max(lessons, old["lessons"])
                xp = max(xp, old["xp"])
                if (attempted, correct, lessons, xp) == tuple(old):
                    return
            db.execute("""
                INSERT OR REPLACE INTO progress(student_id,chapter,attempted,correct,lessons,xp,updated)
                VALUES(?, ?, ?, ?, ?, ?, ?)
            """, (student_id, chapter, attempted, correct, lessons, xp, _now()))
