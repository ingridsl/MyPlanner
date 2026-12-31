import gzip
import json
import pyodbc
from database import connect, initialize
from study import validate_study
import sys
import webbrowser
from contextlib import closing
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from http.client import HTTPConnection, HTTPException
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:8765"

SERVICES = [
    ("BookList", "Sistema", "localhost", 4200, "/", b"<title>BookList"),
    ("BookList", "API", "127.0.0.1", 8001, "/api/health/", {"status": "ok"}),
]


def service_status(name, kind, host, port, path, expected):
    online = False
    try:
        with closing(HTTPConnection(host, port, timeout=2)) as client:
            client.request("GET", path)
            response = client.getresponse()
            if response.status == 200:
                body = response.read(16384)
                online = (expected in body if isinstance(expected, bytes)
                          else json.loads(body) == expected)
    except (OSError, HTTPException, ValueError):
        pass
    return dict(name=name, kind=kind, online=online)


class Planner(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(ROOT / "public"))

    def log_message(self, *args):
        if sys.stderr:
            super().log_message(*args)

    def reply(self, data, status=200):
        body = json.dumps(data,ensure_ascii=False,separators=(",",":")).encode()
        compressed = len(body)>4096 and "gzip" in self.headers.get("Accept-Encoding","")
        if compressed:
            body = gzip.compress(body,compresslevel=5)
        self.send_response(status)
        if compressed:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/build/app.js" and "gzip" in self.headers.get("Accept-Encoding", ""):
            script = ROOT / "public" / "build" / "app.js"
            if script.is_file():
                body = gzip.compress(script.read_bytes(), compresslevel=5)
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript; charset=utf-8")
                self.send_header("Vary", "Accept-Encoding")
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        if self.path == "/api/health":
            return self.reply("MyPlanner")
        if self.path == "/api/services":
            return self.reply([service_status(*service) for service in SERVICES])
        if self.path not in ("/api/events", "/api/theme", "/api/tasks"):
            return super().do_GET()
        try:
            with closing(connect()) as db:
                if self.path == "/api/theme":
                    return self.reply(db.execute("SELECT theme FROM dbo.PlannerSettings WHERE id=1").fetchval())
                if self.path == "/api/tasks":
                    rows = db.execute("SELECT id,topic,title,done FROM dbo.PlannerTasks ORDER BY done,id DESC")
                    return self.reply([dict(zip(("id","topic","title","done"), r)) for r in rows])
                focus = db.execute("SELECT focusId FROM dbo.PlannerSettings WHERE id=1").fetchval()
                rows = db.execute("""SELECT id,CONVERT(char(10),[day],23),
                    CONVERT(char(5),[time],108),title,category,done,notes,revision,study
                    FROM dbo.PlannerEvents ORDER BY [day],[time],id""")
                result = []
                for row in rows:
                    event = dict(zip(("id","day","time","title","category","done","notes","revision"), row))
                    event["focus"] = row[0] == focus and row[1] > datetime.now().date().isoformat()
                    if row[8]:
                        event["study"] = json.loads(row[8])
                    result.append(event)
                self.reply(result)
        except pyodbc.Error:
            self.reply(False, 503)

    def do_POST(self):
        if (self.path not in ("/api/events", "/api/theme", "/api/tasks", "/api/study", "/api/focus") or self.headers.get("Origin") != f"http://127.0.0.1:{self.server.server_port}"
                or self.headers.get("Content-Type") != "application/json"):
            return self.reply(False, 403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= (8000000 if self.path == "/api/study" else 8192):
                raise ValueError
            item = json.loads(self.rfile.read(size))
            if self.path == "/api/theme":
                if item["theme"] not in ("jaguar", "bunny", "capybara"):
                    raise ValueError
                with closing(connect()) as db, db:
                    db.execute("UPDATE dbo.PlannerSettings SET theme=? WHERE id=1", item["theme"])
                return self.reply(True)
            key = item.get("id")
            if key is not None and (type(key) != int or not 0 < key < 2**63):
                raise ValueError
            with closing(connect()) as db, db:
                if self.path == "/api/focus":
                    if key is not None and not db.execute("""SELECT id FROM dbo.PlannerEvents WITH (UPDLOCK)
                            WHERE id=? AND category='Concurso' AND [day] > CAST(GETDATE() AS date)""", key).fetchone():
                        raise ValueError
                    cursor = db.execute("UPDATE dbo.PlannerSettings SET focusId=? WHERE id=1", key)
                elif self.path == "/api/study":
                    revision = item["revision"]
                    if type(revision) != int or not 0 <= revision < 2**31:
                        raise ValueError
                    row = db.execute("""SELECT CONVERT(char(10),[day],23) FROM dbo.PlannerEvents
                        WITH (UPDLOCK) WHERE id=? AND category='Concurso' AND revision=?""", key, revision).fetchone()
                    if not row:
                        return self.reply(False, 409)
                    validate_study(item["study"], row[0])
                    cursor = db.execute("""UPDATE dbo.PlannerEvents SET study=?,revision=revision+1
                        WHERE id=?""", json.dumps(item["study"],ensure_ascii=False), key)
                elif self.path == "/api/tasks":
                    topic = item["topic"]
                    if topic not in ("viagens", "dinheiro", "livros"):
                        raise ValueError
                    if item.get("delete"):
                        cursor = db.execute("DELETE FROM dbo.PlannerTasks WHERE id=? AND topic=?", key, topic)
                    else:
                        title = item["title"].strip()
                        if not 1 <= len(title) <= 150:
                            raise ValueError
                        done = bool(item.get("done"))
                        if key is None:
                            cursor = db.execute("INSERT INTO dbo.PlannerTasks(title,done,topic) VALUES(?,?,?)", title, done, topic)
                        else:
                            cursor = db.execute("UPDATE dbo.PlannerTasks SET title=?,done=? WHERE id=? AND topic=?", title, done, key, topic)
                elif item.get("delete"):
                    db.execute("UPDATE dbo.PlannerSettings SET focusId=NULL WHERE focusId=?", key)
                    cursor = db.execute("DELETE FROM dbo.PlannerEvents WHERE id=?", (key,))
                else:
                    day, time = item["day"], item["time"]
                    title = item["title"].strip()
                    stamp = day + " " + time
                    if (datetime.strptime(stamp, "%Y-%m-%d %H:%M").isoformat(timespec="minutes", sep=" ") != stamp
                            or not 1 <= len(title) <= 120 or item["category"] not in
                            ("Pessoal", "Trabalho", "Estudos", "Saúde", "Concurso")):
                        raise ValueError
                    notes = item.get("notes") or ""
                    if not isinstance(notes, str) or len(notes)>1000:
                        raise ValueError
                    values = (day, time, title, item["category"], bool(item.get("done")), notes)
                    if key is None:
                        cursor = db.execute("INSERT INTO dbo.PlannerEvents([day],[time],title,category,done,notes) VALUES(?,?,?,?,?,?)", values)
                    else:
                        if day <= datetime.now().date().isoformat() or item["category"] != "Concurso":
                            db.execute("UPDATE dbo.PlannerSettings SET focusId=NULL WHERE focusId=?", key)
                        cursor = db.execute("UPDATE dbo.PlannerEvents SET [day]=?,[time]=?,title=?,category=?,done=?,notes=? WHERE id=?", values + (key,))
                if not cursor.rowcount:
                    return self.reply(False, 404)
        except (ValueError, TypeError, KeyError, AttributeError):
            return self.reply(False, 400)
        except pyodbc.Error:
            return self.reply(False, 500)
        self.reply(True)


class PlannerServer(ThreadingHTTPServer):
    # Windows allows duplicate listeners when SO_REUSEADDR is enabled.
    allow_reuse_address = sys.platform != "win32"


if __name__ == "__main__":
    initialize()
    try:
        server = PlannerServer(("127.0.0.1", 8765), Planner)
    except OSError:
        if json.load(urlopen(URL + "/api/health", timeout=2)) != "MyPlanner":
            raise
        webbrowser.open(URL)
    else:
        if "--open" in sys.argv:
            webbrowser.open(URL)
        server.serve_forever()
