import json
import sqlite3
import sys
import webbrowser
from contextlib import closing
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
DB = ROOT / "agenda.sqlite3"
URL = "http://127.0.0.1:8765"


class Planner(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(ROOT / "public"))

    def log_message(self, *args):
        if sys.stderr:
            super().log_message(*args)

    def reply(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            return self.reply("MyPlanner")
        if self.path != "/api/events":
            return super().do_GET()
        with closing(sqlite3.connect(DB)) as db:
            db.row_factory = sqlite3.Row
            self.reply([dict(r) for r in db.execute("SELECT * FROM events ORDER BY day,time,id")])

    def do_POST(self):
        if (self.path != "/api/events" or self.headers.get("Origin") != f"http://127.0.0.1:{self.server.server_port}"
                or self.headers.get("Content-Type") != "application/json"):
            return self.reply(False, 403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 8192:
                raise ValueError
            item = json.loads(self.rfile.read(size))
            key = item.get("id")
            if key is not None and (type(key) != int or not 0 < key < 2**63):
                raise ValueError
            with closing(sqlite3.connect(DB)) as db, db:
                if item.get("delete"):
                    cursor = db.execute("DELETE FROM events WHERE id=?", (key,))
                else:
                    day, time = item["day"], item["time"]
                    title = item["title"].strip()
                    stamp = day + " " + time
                    if (datetime.strptime(stamp, "%Y-%m-%d %H:%M").isoformat(timespec="minutes", sep=" ") != stamp
                            or not 1 <= len(title) <= 120 or item["category"] not in
                            ("Pessoal", "Trabalho", "Estudos", "Saúde")):
                        raise ValueError
                    values = (day, time, title, item["category"], bool(item.get("done")))
                    if key is None:
                        cursor = db.execute("INSERT INTO events(day,time,title,category,done) VALUES(?,?,?,?,?)", values)
                    else:
                        cursor = db.execute("UPDATE events SET day=?,time=?,title=?,category=?,done=? WHERE id=?", values + (key,))
                if not cursor.rowcount:
                    return self.reply(False, 404)
        except (ValueError, TypeError, KeyError, AttributeError):
            return self.reply(False, 400)
        except sqlite3.Error:
            return self.reply(False, 500)
        self.reply(True)


def initialize():
    with closing(sqlite3.connect(DB)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS events(
            id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, time TEXT,
            title TEXT, category TEXT, done INTEGER)""")

if __name__ == "__main__":
    initialize()
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8765), Planner)
    except OSError:
        if json.load(urlopen(URL + "/api/health", timeout=2)) != "MyPlanner":
            raise
        webbrowser.open(URL)
    else:
        if "--open" in sys.argv:
            webbrowser.open(URL)
        server.serve_forever()
