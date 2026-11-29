import pytest

from solution import Agent


def scripted(*steps):
    """A model that replies with the next step each call, and can look at the last tool result."""
    it = iter(steps)

    def model(msgs):
        step = next(it)
        return step(msgs) if callable(step) else step
    return model


def final(text):
    return {"type": "final", "text": text}


def call(name, **args):
    return {"type": "tool", "name": name, "args": args}


class Flaky(Exception):
    retryable = True


@pytest.mark.level1
def test_loop_and_step_limit():
    tools = {"price": lambda sku: {"A1": 4.5}[sku]}
    a = Agent(scripted(call("price", sku="A1"), lambda m: final(f"It costs {m[-1]['content']}")), tools)
    assert a.run("price of A1?") == "It costs 4.5"
    loop = Agent(lambda m: call("price", sku="A1"), tools, max_steps=3)
    assert loop.run("x") == "STOPPED: step limit"
    seen = []
    b = Agent(lambda m: (seen.append(len(m)), final("ok"))[1], tools)
    b.run("one"); b.run("two")
    assert seen == [1, 1]


@pytest.mark.level2
def test_errors_go_back_to_the_model():
    tools = {"div": lambda a, b: a / b}
    a = Agent(scripted(call("nope"), lambda m: final(m[-1]["content"])), tools)
    assert a.run("x") == "ERROR: unknown tool nope"
    b = Agent(scripted(call("div", a=1, b=0), lambda m: final(m[-1]["content"])), tools)
    assert b.run("x").startswith("ERROR: ZeroDivisionError:")
    c = Agent(scripted(call("div", a=1), lambda m: final(m[-1]["content"])), tools)
    assert c.run("x").startswith("ERROR: TypeError:")


@pytest.mark.level3
def test_retries_budget_trace():
    n = {"calls": 0}

    def flaky():
        n["calls"] += 1
        if n["calls"] < 3:
            raise Flaky("busy")
        return "ok"
    a = Agent(scripted(call("f"), lambda m: final(m[-1]["content"])), {"f": flaky})
    assert a.run("x") == "ok" and n["calls"] == 3
    assert a.trace() == [("model", "tool"), ("tool", "f"), ("tool", "f"), ("tool", "f"), ("model", "final")]

    def always():
        raise Flaky("down")
    b = Agent(scripted(call("f"), lambda m: final(m[-1]["content"])), {"f": always})
    assert b.run("x") == "ERROR: Flaky: down"
    c = Agent(lambda m: call("f"), {"f": lambda: 1}, max_steps=50, max_tool_calls=4)
    assert c.run("x") == "STOPPED: tool budget"
    assert c.trace().count(("tool", "f")) == 4


@pytest.mark.level4
def test_evaluate():
    tools = {"stock": lambda sku: {"A1": 3, "B2": 0}[sku], "price": lambda sku: 9.99}

    def model(msgs):
        q = msgs[0]["content"]
        if msgs[-1]["role"] == "tool":
            return final(f"answer: {msgs[-1]['content']}")
        if "stock" in q:
            return call("stock", sku=q.split()[-1])
        if "price" in q:
            return call("price", sku=q.split()[-1])
        return final("I don't know")
    a = Agent(model, tools)
    r = a.evaluate([
        {"input": "stock of A1", "expect_contains": "answer: 3", "expect_tools": ["stock"]},
        {"input": "price of A1", "expect_contains": "9.99", "expect_tools": ["price"]},
        {"input": "hello", "expect_contains": "hi", "expect_tools": []},
        {"input": "stock of B2", "expect_contains": "answer: 0", "expect_tools": ["price"]},
    ])
    assert r == {"passed": 3, "failed": ["hello"], "tool_accuracy": 0.75}
