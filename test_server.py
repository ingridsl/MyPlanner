from http.server import HTTPServer
import planner

# A single connection keeps local temporary tables scoped to this test.
db = planner.connect()
db.execute("SELECT TOP 0 * INTO #Events FROM dbo.PlannerEvents")
db.execute("SELECT TOP 0 * INTO #Tasks FROM dbo.PlannerTasks")
db.execute("SELECT TOP 0 * INTO #Settings FROM dbo.PlannerSettings")
db.execute("INSERT INTO #Settings VALUES (1,'jaguar')")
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


planner.connect = TestConnection
http = HTTPServer(("127.0.0.1", 0), planner.Planner)
print(http.server_port, flush=True)
http.serve_forever()
