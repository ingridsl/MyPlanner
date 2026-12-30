"""Import the reviewed ANPD/BACEN/DPDF mapping, preserving unrelated study data."""
import csv
import json
import sys
from contextlib import closing
from datetime import datetime
from pathlib import Path

from database import connect
from study import validate_study


# The source file has no area column. Its first topics are the basic subjects.
BASIC = {"ANPD": 8, "BACEN": 4, "DPDF": 7}


def read_csv(path):
    groups = {}
    with path.open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            src, topic = row["source"].split(" | ", 1)
            dst, name = row["target"].split(" | ", 1)
            if row["comparacao"] != f"{src} -> {dst}":
                raise ValueError("Sentido inconsistente")
            target = None if row["tipo"] == "Sem equivalência" else name
            groups.setdefault((src,dst), {}).setdefault(topic, []).append(
                [target, int(row["value"]), row["justificativa"]])
    reference = json.loads(Path("public/equivalencias.json").read_text(encoding="utf8"))
    expected = {(g["source"], g["target"]):dict(g["topics"]) for g in reference}
    if groups != expected or len(groups)!=6:
        raise ValueError("CSV diferente da referência revisada")
    for topics in groups.values():
        if any(sum(r[1] for r in rows)!=100 for rows in topics.values()):
            raise ValueError("Distribuição incompleta")
    return groups


def migrate(db, groups, apply):
    rows = db.execute("""SELECT id,title,study,revision,CONVERT(char(10),[day],23)
        FROM dbo.PlannerEvents WITH (UPDLOCK) WHERE category='Concurso'
        AND title IN ('ANPD','BACEN','DPDF')""").fetchall()
    exams = {r.title:r for r in rows}
    if len(rows)!=3 or set(exams)!=set(BASIC):
        raise ValueError("Esperado um único cadastro por prova")
    catalogs = {}
    for (src, dst), topics in groups.items():
        indexed = {name:0 if i<BASIC[src] else 2 for i,name in enumerate(topics)}
        if catalogs.setdefault(src,indexed)!=indexed:
            raise ValueError("Listas inconsistentes")
    snapshot = {r.title:dict(id=r.id,revision=r.revision,study=json.loads(r.study)) for r in rows}
    if apply:
        folder = Path("backups")
        folder.mkdir(exist_ok=True)
        path = folder / datetime.now().strftime("antes-equivalencias-%Y%m%d-%H%M%S.json")
        with path.open("x",encoding="utf8") as f:
            json.dump(snapshot,f,ensure_ascii=False,indent=2)
        print(path)
    for src, exam in exams.items():
        data = json.loads(exam.study)
        ids = {e.id for e in rows}
        previous = data.get("links",[])
        if data.get("csvDirections"):
            raise ValueError("Importação já realizada")
        links = [l for l in previous if l["id"] not in ids]
        directions = []
        for (origin,dst), topics in groups.items():
            if origin!=src:
                continue
            dest = exams[dst].id
            missing = []
            for name, records in topics.items():
                for other, value, reason in records:
                    if other is None:
                        missing.append(dict(topic=name,percent=value,reason=reason))
                    else:
                        links.append(dict(source=catalogs[src][name],target=catalogs[dst][other],
                            fromTopic=name,toTopic=other,percent=value,id=dest,external=dst,
                            reason=reason,imported=True))
            directions.append(dict(id=dest,missing=missing))
        data.update(links=links,csvDirections=directions,csvTopics=catalogs[src])
        validate_study(data,exam[4])
        print(src,len(previous),"->",len(links), "links,",sum(len(d["missing"]) for d in directions),"unmatched")
        if apply:
            payload=json.dumps(data,ensure_ascii=False,separators=(",",":"))
            db.execute("UPDATE dbo.PlannerEvents SET study=?, revision=revision+1 WHERE id=?",payload,exam.id)
            saved=db.execute("SELECT study FROM dbo.PlannerEvents WHERE id=?",exam.id).fetchval()
            if json.loads(saved)!=data:
                raise ValueError("Falha de verificação do banco")


if __name__=="__main__":
    groups=read_csv(Path(sys.argv[1]))
    with closing(connect()) as db,db:
        migrate(db,groups,"--apply" in sys.argv)

