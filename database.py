from pathlib import Path
import pyodbc

config = dict(line.split("=", 1) for line in Path(__file__).with_name(".env").read_text(
    encoding="utf-8-sig").splitlines() if line and not line.startswith("#"))


def connect(database=None, autocommit=False):
    options = {"DRIVER": config["DB_DRIVER"], "SERVER": config["DB_SERVER"],
               "DATABASE": database or config["DB_NAME"], "UID": config["DB_USER"],
               "PWD": config["DB_PASSWORD"]}
    connection = ";".join(k + "={" + v.replace("}", "}}") + "}" for k, v in options.items())
    return pyodbc.connect(connection, timeout=4, autocommit=autocommit)


def initialize():
    from contextlib import closing
    with closing(connect()) as db, db:
        db.execute("""
            IF OBJECT_ID('dbo.PlannerEvents', 'U') IS NULL
            CREATE TABLE dbo.PlannerEvents(
                id INT IDENTITY PRIMARY KEY,
                [day] DATE NOT NULL, [time] TIME(0) NOT NULL,
                title NVARCHAR(240) NOT NULL, category NVARCHAR(20) NOT NULL,
                done BIT NOT NULL)
        """)
        db.execute("""
            IF COL_LENGTH('dbo.PlannerEvents', 'notes') IS NULL
                ALTER TABLE dbo.PlannerEvents ADD notes NVARCHAR(2000) NULL
        """)
        db.execute("""
            IF COL_LENGTH('dbo.PlannerEvents', 'study') IS NULL
                ALTER TABLE dbo.PlannerEvents ADD study NVARCHAR(MAX) NULL,
                    revision INT NOT NULL DEFAULT 0
        """)
        db.execute("""
            IF OBJECT_ID('dbo.PlannerTasks', 'U') IS NULL
            CREATE TABLE dbo.PlannerTasks(
                id INT IDENTITY PRIMARY KEY,
                topic VARCHAR(12) NOT NULL CHECK(topic IN ('viagens','dinheiro','livros')),
                title NVARCHAR(300) NOT NULL, done BIT NOT NULL)
        """)
        db.execute("""
            IF OBJECT_ID('dbo.PlannerSettings', 'U') IS NULL
            BEGIN
                CREATE TABLE dbo.PlannerSettings(
                    id INT PRIMARY KEY CHECK(id=1),
                    theme VARCHAR(12) NOT NULL CHECK(theme IN ('jaguar','bunny','capybara')))
                INSERT INTO dbo.PlannerSettings(id,theme) VALUES (1,'jaguar')
            END
        """)
        db.execute("""
            IF COL_LENGTH('dbo.PlannerSettings', 'focusId') IS NULL
                ALTER TABLE dbo.PlannerSettings ADD focusId INT NULL
        """)

