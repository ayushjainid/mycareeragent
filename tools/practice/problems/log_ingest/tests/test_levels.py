import pytest

from solution import Ingest


@pytest.mark.level1
def test_parse_and_count():
    g = Ingest()
    assert g.add("10|api|INFO|started") is True
    assert g.add("11|api|ERROR|boom") is True
    assert g.add("12|db|WARN|slow query") is True
    for bad in ("x|api|INFO|m", "10|api|TRACE|m", "10||INFO|m", "10|api|INFO", "10|api|INFO|a|b"):
        assert g.add(bad) is False
    assert g.count() == 3 and g.count("api") == 2 and g.count("none") == 0


@pytest.mark.level2
def test_queries():
    g = Ingest()
    for line in ("5|api|INFO|b", "3|api|ERROR|a", "5|api|INFO|c", "9|api|INFO|d", "4|db|INFO|x", "6|db|INFO|y", "7|web|INFO|z"):
        g.add(line)
    assert g.query("api", 3, 9) == ["a", "b", "c"]
    assert g.query("api", 0, 100, level="ERROR") == ["a"]
    assert g.top_services(2) == ["api(4)", "db(2)"]
    assert g.top_services(5) == ["api(4)", "db(2)", "web(1)"]


@pytest.mark.level3
def test_duplicates_and_late_lines():
    g = Ingest()
    assert g.add("100|api|ERROR|timeout") is True
    assert g.add("150|api|ERROR|timeout") is False      # within 60s
    assert g.add("161|api|ERROR|timeout") is True       # 61s after the stored copy
    assert g.add("50|api|ERROR|timeout") is False       # late, but within 60s of the copy at 100
    assert g.add("30|api|ERROR|timeout") is True        # late and 70s before it
    assert g.count("api") == 3
    assert g.add("90|db|ERROR|timeout") is True         # other service
    assert g.add("20|api|INFO|boot") is True            # out of order
    assert g.query("api", 0, 1000) == ["boot", "timeout", "timeout", "timeout"]


@pytest.mark.level4
def test_error_rates_and_alerts():
    g = Ingest()
    for i in range(10):
        g.add(f"{100 + i}|api|{'ERROR' if i % 2 else 'INFO'}|m{i}")
    for i in range(4):
        g.add(f"{100 + i}|db|ERROR|e{i}")
    for i in range(6):
        g.add(f"{100 + i}|web|{'ERROR' if i < 5 else 'INFO'}|w{i}")
    assert g.error_rate("api", 10, 109) == 0.5
    assert g.error_rate("api", 5, 109) == 0.6          # 105..109
    assert g.error_rate("none", 10, 109) == 0.0
    assert g.alerts(0.5, 60, 109) == ["web(0.83)", "api(0.5)"]   # db has only 4 events
