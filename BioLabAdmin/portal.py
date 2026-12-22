"""BioLab's local classroom server. The static learner site is never a server root."""
from collections import defaultdict, deque
from http import HTTPStatus
from http.cookies import SimpleCookie, CookieError
from pathlib import Path
from threading import RLock
import html
import json
import logging
import mimetypes
import re
import secrets
import time
from .store import Store

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / "BioLab"
CATALOG = json.loads((HERE / "catalog.json").read_text(encoding="utf-8"))
CHAPTER = re.compile(r"/(?:html/|js/(?:content/)?)chapter([1-9][0-9]?)\.(html|js)")
CARD = re.compile(r'<a href="html/chapter(\d+)\.html">.*?</a>',re.S)
LOGIN = "/api/admin/login"
COOKIE_AGE = 8 * 3600
MAX_JSON_BYTES = 16384

def encode(value):
    return json.dumps(value, ensure_ascii=True, separators=(",", ":")).encode()

class Problem(Exception):
    def __init__(self,status,message):
        super().__init__(message)
        self.status=status

class Portal:
    def __init__(self, directory, origin):
        directory=Path(directory).expanduser().resolve()
        if directory.is_relative_to(SITE):
            raise ValueError("Choose a data directory outside BioLab.")
        directory.mkdir(mode=0o700,parents=True,exist_ok=True)
        self.origin = origin.rstrip("/")
        self.secure = self.origin.startswith("https://")
        self.host = self.origin.split("://",1)[1].lower()
        self.store = Store(directory / "school.sqlite3", CATALOG)
        namespace = directory / "namespace"
        if not namespace.is_file():
            namespace.write_text(secrets.token_hex(16),encoding="ascii")
        self.namespace = namespace.read_text(encoding="ascii").strip()
        self.lock=RLock()
        self.failures=defaultdict(deque)
        self.files={}
        for f in SITE.rglob("*"):
            rel=f.relative_to(SITE)
            if not f.is_file() or f.is_symlink() or not f.resolve().is_relative_to(SITE): continue
            if any(part.startswith(".") for part in rel.parts): continue
            if rel.as_posix()=="index.html" or (rel.parts[0] in {"css","js","images","html","fonts"} and f.suffix.lower() in {".html",".jpg",".png",".svg",".css",".js",".woff2",".jpeg",".webp",".gif"}):
                self.files["/"+rel.as_posix()]=f
        for name in ("index.html","admin.js","admin.css"):
            self.files["/admin/"+name]=HERE/name
        for name in ("student.js","student.css"):
            self.files["/classroom/"+name]=HERE/name

    @staticmethod
    def token(environ,kind):
        jar=SimpleCookie()
        try:jar.load(environ.get("HTTP_COOKIE",""))
        except CookieError:return ""
        c=jar.get("bl_"+kind)
        return c.value if c else ""

    def cookie(self,kind,token=""):
        path="/api/admin/" if kind=="admin" else "/"
        flags="; HttpOnly; SameSite=Strict" + ("; Secure" if self.secure else "")
        return ("Set-Cookie", f"bl_{kind}={token}; Path={path}; Max-Age={COOKIE_AGE if token else 0}"+flags)

    def user(self,env,kind):
        token=self.token(env,kind)
        return self.store.session(kind,token) if token else None

    def auth(self,kind,login,password):
        if not isinstance(password,str) or not isinstance(login,str) or len(login)>40 or len(password)>256:
            raise Problem(400,"Check your sign-in details.")
        with self.lock:
            # Two buckets protect individual accounts and cap work for unknown login IDs.
            now=time.monotonic()
            who=(kind,login.strip().lower() if kind=="student" else "")
            for k in list(self.failures):
                q=self.failures[k]
                while q and now-q[0]>60:q.popleft()
                if not q:del self.failures[k]
            if len(self.failures.get(kind,()))>=80 or len(self.failures.get(who,()))>=8:
                raise Problem(429,"Too many sign-in attempts. Wait one minute and try again.")
            token=self.store.authenticate(kind,login,password)
            if not token:
                self.failures[kind].append(now)
                self.failures[who].append(now)
                raise Problem(401,"Sign-in details were not accepted.")
            self.failures.pop(who,None)
            return token

    def body(self,env):
        if env.get("HTTP_ORIGIN","").lower()!=self.origin or env.get("HTTP_SEC_FETCH_SITE","same-origin")!="same-origin":
            raise Problem(403,"Open this form from the BioLab site.")
        if env.get("CONTENT_TYPE","").split(";")[0].strip().lower()!="application/json":
            raise Problem(415,"Use JSON.")
        try:size=int(env.get("CONTENT_LENGTH",""))
        except ValueError:raise Problem(400,"Invalid request length.")
        if not 0<size<=MAX_JSON_BYTES:raise Problem(413,"Request is too large or empty.")
        try:result=json.loads(env["wsgi.input"].read(size).decode())
        except (UnicodeError,ValueError,RecursionError):raise Problem(400,"Invalid JSON.")
        if not isinstance(result,dict):raise Problem(400,"Expected an object.")
        return result

    def api(self,env,method,path,headers):
        data=self.body(env) if method=="POST" else {}
        if path.startswith("/api/student/"):kind="student"
        elif path.startswith("/api/admin/"):kind="admin"
        else:raise Problem(404,"Page not found.")
        action=path.split("/",3)[3]
        if action=="login" and method=="POST":
            tok=self.auth(kind, data.get("login","") if kind=="student" else "",data.get("code" if kind=="student" else "password",""))
            previous=self.token(env,kind)
            if previous:self.store.logout(kind,previous)
            headers.append(self.cookie(kind,tok))
            return {}
        if action=="logout" and method=="POST":
            self.store.logout(kind,self.token(env,kind))
            headers.append(self.cookie(kind))
            return {}
        user=self.user(env,kind)
        if kind=="student" and method=="GET" and action=="session":
            return {"student":user}
        if not user:raise Problem(401,"Please sign in again.")
        if kind=="student":
            if method=="POST" and action=="progress":
                if user["id"]!=data.pop("studentId",None):raise Problem(403,"Student session changed.")
                chapter=data.pop("chapter",None)
                if type(chapter) is not int:raise Problem(400,"Invalid chapter.")
                self.store.update_progress(user["id"],chapter,data)
                return {}
            raise Problem(404,"Page not found.")
        if method=="GET" and action=="session":return {}
        if method=="GET" and action=="dashboard":return self.store.dashboard()
        if method!="POST":raise Problem(405,"This action needs a form submission.")
        if action=="password":
            check=self.auth("admin","",data.get("current",""))
            self.store.logout("admin",check)
            self.store.set_password(data.get("password"))
            headers.append(self.cookie("admin"))
            return {}
        if action=="students":
            return self.store.create_student(data.get("name"), data.get("login"),data.get("group",""))
        item=re.fullmatch(r"(students|chapters)/([1-9][0-9]{0,8})",action)
        if item:
            num=int(item.group(2))
            if item.group(1)=="students":return self.store.update_student(num,data)
            self.store.update_chapter(num,data)
            return {}
        if action=="notice":
            self.store.set_notice(data.get("text"))
            return {}
        raise Problem(404,"Page not found.")

    def school_html(self,s,public,user):
        chapters={c["id"]:c for c in public["chapters"] if c["visible"]}
        scope=f".school.{self.namespace}.{user['id']}" if user else ""
        def card(match):
            n=int(match[1])
            if n not in chapters:return ""
            text=html.escape(chapters[n]["title"])
            entry=re.sub(r'(</small>).*?(<span class="chapter-progress">)',lambda m:m[1]+"\n            "+text+"\n            "+m[2],match[0],flags=re.S)
            return re.sub(r'data-key="([^"]+)"',lambda m:'data-key="'+m[1]+scope+'"',entry)
        s=CARD.sub(card,s)
        if not chapters:
            s=s.replace('      </nav>','        <p class="class-empty">No chapters are published yet.</p>\n      </nav>')
        # The static edition's legacy connector is separate from this classroom.
        s=s.replace('<div class="sync-preference">','<div class="sync-preference" hidden inert style="display:none">')
        config=encode(dict(student=user,notice=public["notice"],chapters=list(chapters.values()),scope=scope))
        safe=config.decode().replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
        s=s.replace("</head>",'<link rel="stylesheet" href="/classroom/student.css"><script>window.BioLabSchool='+safe+';</script></head>')
        return s.replace("</body>",'<script src="/classroom/student.js"></script></body>')

    def asset(self,env,path):
        path={"/":"/index.html","/admin/":"/admin/index.html"}.get(path,path)
        f=self.files.get(path)
        if f is None or not f.is_file():raise Problem(404,"Page not found.")
        admin=path.startswith("/admin/")
        chapter=CHAPTER.fullmatch(path)
        if chapter or path=="/index.html":
            public=self.store.public()
            if chapter and not any(c["visible"] and c["id"]==int(chapter[1]) for c in public["chapters"]):
                raise Problem(404,"This chapter is currently unavailable.")
        content=f.read_bytes()
        mime={".js":"text/javascript",".css":"text/css",".woff2":"font/woff2",".svg":"image/svg+xml"}.get(f.suffix,mimetypes.guess_type(f.name)[0] or "application/octet-stream")
        if mime.startswith("text/"):mime+="; charset=utf-8"
        if not admin and f.suffix==".html":
            content=self.school_html(content.decode(),public,self.user(env,"student")).encode()
        elif chapter and f.suffix==".js" and path.startswith("/js/chapter"):
            # Keep the study files portable. Apply the classroom namespace only on this server.
            code=content.decode()
            code,count=re.subn(r'(KEY = "biolab\.ch\d+\.v\d+")',r'\1 + window.BioLabSchool.scope',code,count=1)
            if count!=1:raise RuntimeError("Chapter save key was not found.")
            code=re.sub(r'"https://script\.google\.com/macros/s/[^"]+"','"/api/legacy-disabled"',code)
            content=code.encode()
        elif path=="/js/typography.js":
            content=content.replace(b'+ version + ".fonts"',b'+ version + window.BioLabSchool.scope + ".fonts"')
        return mime,content

    def __call__(self,env,start_response):
        path=env["PATH_INFO"]
        method=env["REQUEST_METHOD"]
        is_api=path.startswith("/api/")
        admin=path.startswith("/admin")
        headers=[("Cache-Control","private, no-store"),("Referrer-Policy","no-referrer"),
                 ("X-Content-Type-Options","nosniff"),("X-Frame-Options","DENY"),
                 ("Cross-Origin-Resource-Policy","same-origin"),("Permissions-Policy","camera=(), microphone=(), geolocation=()")]
        script="'self'" if admin or is_api else "'self' 'unsafe-inline'"
        headers.append(("Content-Security-Policy","default-src 'self'; script-src "+script+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"))
        status=200
        try:
            if env.get("HTTP_HOST","").lower()!=self.host:raise Problem(400,"Use the configured BioLab address.")
            if method not in ("GET","HEAD","POST"):raise Problem(405,"Unsupported request.")
            if is_api:
                mime="application/json"
                result=encode(self.api(env,method,path,headers))
            elif method=="POST":raise Problem(405,"Form submission not accepted here.")
            elif path=="/admin":
                status,mime,result=302,"text/plain",b""
                headers.append(("Location","/admin/"))
            elif path=="/favicon.ico":status,mime,result=204,"image/x-icon",b""
            else:mime,result=self.asset(env,path)
        except Exception as e:
            if isinstance(e,Problem):status,msg=e.status,str(e)
            elif isinstance(e,ValueError) and not isinstance(e,UnicodeError):status,msg=400,str(e)
            else:
                status,msg=500,"Could not complete that request."
                logging.error("Request error (%s)",type(e).__name__)
            if is_api:mime,result="application/json",encode({"error":msg})
            else:
                mime="text/html; charset=utf-8"
                result=('<!doctype html><meta name="viewport" content="width=device-width"><title>BioLab</title><main style="font:18px system-ui;max-width:490px;margin:15vh auto;padding:20px"><h1>BioLab</h1><p>'+html.escape(msg)+'</p><a href="/">Back to the library</a></main>').encode()
        headers.extend([("Content-Type",mime),("Content-Length",str(len(result)))])
        start_response(f"{status} {HTTPStatus(status).phrase}",headers)
        return [b"" if method=="HEAD" else result]
