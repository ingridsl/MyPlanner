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


def text(value):
    require(isinstance(value, str) and len(value) <= 120)


def validate_study(data, exam_day):
    rules = data["rules"]
    text(rules["board"])
    require(rules["kind"] in ("Certo e errado", "ABCDE"))
    require(type(rules["penalty"]) is bool and type(rules["extra"]) is bool)
    require(isinstance(rules["areas"], list) and len(rules["areas"]) == 3)
    for area in rules["areas"]:
        weight(area["weight"])
        require(isinstance(area["topics"], list))
        for topic in area["topics"]:
            text(topic)
            require(topic.strip())
    count(data["goal"])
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
                text(row["topic"])
                for field in ("right", "wrong", "blank"):
                    count(row[field])
                    total += row[field]
            require(total > 0)
