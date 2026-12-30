from http.server import ThreadingHTTPServer
from threading import Lock
import planner

# Serialize database requests on the shared temporary-table connection.
lock = Lock()
db = planner.connect()
db.execute("SELECT TOP 0 * INTO #Events FROM dbo.PlannerEvents")
db.execute("ALTER TABLE #Events ADD DEFAULT 0 FOR revision")
db.execute("SELECT TOP 0 * INTO #Tasks FROM dbo.PlannerTasks")
db.execute("SELECT TOP 0 * INTO #Settings FROM dbo.PlannerSettings")
db.execute("INSERT INTO #Settings(id,theme) VALUES (1,'jaguar')")
db.commit()


class TestConnection:
    def execute(self, sql, *args):
        sql = sql.replace("dbo.PlannerEvents", "#Events").replace("dbo.PlannerSettings", "#Settings")
        return db.execute(sql.replace("dbo.PlannerTasks", "#Tasks"), *args)

    def __enter__(self):
        return self

    def __exit__(self, error, *_):
        db.rollback() if error else db.commit()

    def close(self):
        pass


class TestPlanner(planner.Planner):
    def do_GET(self):
        with lock:
            super().do_GET()

    def do_POST(self):
        with lock:
            super().do_POST()


planner.connect = TestConnection
http = ThreadingHTTPServer(("127.0.0.1", 0), TestPlanner)
print(http.server_port, flush=True)
http.serve_forever()
