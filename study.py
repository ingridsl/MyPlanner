from datetime import date


def require(condition):
    if not condition:
        raise ValueError


def valid_day(day):
    require(date.fromisoformat(day).isoformat() == day)


def count(value):
    require(type(value) is int and 0 <= value <= 10000000)


def weight(value):
    require(type(value) in (float, int) and 0 < value <= 1000)


def text(value, limit=120):
    require(isinstance(value, str) and len(value) <= limit)


def topic_name(value):
    text(value, limit=1000)


def validate_study(data, exam_day):
    rules = data["rules"]
    margin = rules.get("margin", 10)
    require(type(margin) in (int, float) and 0 <= margin <= 100)
    text(rules["board"])
    require(rules["kind"] in ("Certo e errado", "ABCDE"))
    require(type(rules["penalty"]) is bool and type(rules["extra"]) is bool)
    require(isinstance(rules["areas"], list) and len(rules["areas"]) == 3)
    for area in rules["areas"]:
        weight(area["weight"])
        minimum = area.get("minimum")
        if minimum is not None:
            require(type(minimum) in (int, float) and 0 <= minimum <= 10000000000)
        require(isinstance(area["topics"], list))
        for topic in area["topics"]:
            topic_name(topic)
            require(topic.strip())
    count(data["goal"])
    previous = data.get("pastTopics", [])
    require(isinstance(previous, list))
    for entry in previous:
        require(type(entry["area"]) is int and entry["area"] in (0, 1, 2))
        topic_name(entry["topic"])
        require(entry["topic"].strip())
        if "confidence" in entry:
            require(type(entry["confidence"]) is int and 0 <= entry["confidence"] <= 100)
    for day, tasks in data.get("daily", {}).items():
        valid_day(day)
        require(isinstance(tasks, list))
        for task in tasks:
            text(task["name"])
            require(task["name"].strip() and type(task["done"]) is bool)
        require(sum(t["done"] for t in tasks) <= data["log"].get(day, 0))
    links = data.get("links", [])
    require(isinstance(links, list))
    for link in links:
        require(link["source"] in (0, 1, 2) and link["target"] in (0, 1, 2))
        require(type(link["percent"]) is int and 0 <= link["percent"] <= 100)
        text(link["external"])
        topic_name(link["fromTopic"])
        topic_name(link["toTopic"])
        require((type(link["id"]) is int and link["id"] > 0) or
                (link["id"] is None and link["external"].strip()))
    if data["deadline"] != "":
        valid_day(data["deadline"])
        require(data["deadline"] <= exam_day)
    for day, amount in data["log"].items():
        valid_day(day)
        count(amount)
    require(isinstance(data["mocks"], list))
    for mock in data["mocks"]:
        text(mock["name"])
        text(mock["board"])
        require(mock["kind"] in ("Certo e errado", "ABCDE"))
        valid_day(mock["day"])
        require(type(mock["penalty"]) is bool)
        require([p["index"] for p in mock["parts"]] in ([0, 2], [0, 1, 2]))
        for part in mock["parts"]:
            weight(part["weight"])
            require(isinstance(part["rows"], list) and part["rows"])
            total = 0
            for row in part["rows"]:
                topic_name(row["topic"])
                for field in ("right", "wrong", "blank"):
                    count(row[field])
                    total += row[field]
            require(total > 0)
