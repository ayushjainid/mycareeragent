import pytest

from solution import InMemoryDB

pytestmark = []


@pytest.mark.level1
def test_set_get_delete():
    db = InMemoryDB()
    assert db.get("a", "x") is None
    db.set("a", "x", "1")
    db.set("a", "y", "2")
    db.set("a", "x", "3")
    assert db.get("a", "x") == "3"
    assert db.delete("a", "x") is True
    assert db.delete("a", "x") is False
    assert db.get("a", "x") is None
    assert db.delete("nope", "x") is False


@pytest.mark.level2
def test_scans():
    db = InMemoryDB()
    for f, v in [("b", "2"), ("a", "1"), ("ab", "3"), ("c", "4")]:
        db.set("k", f, v)
    assert db.scan("k") == ["a(1)", "ab(3)", "b(2)", "c(4)"]
    assert db.scan_by_prefix("k", "a") == ["a(1)", "ab(3)"]
    assert db.scan("missing") == []
    assert db.scan_by_prefix("k", "z") == []


@pytest.mark.level3
def test_ttl():
    db = InMemoryDB()
    db.set_at_with_ttl("k", "a", "1", 10, 5)   # visible 10..14
    db.set_at("k", "b", "2", 11)
    assert db.get_at("k", "a", 14) == "1"
    assert db.get_at("k", "a", 15) is None
    assert db.scan_at("k", 16) == ["b(2)"]
    assert db.delete_at("k", "a", 20) is False
    db.set_at_with_ttl("k", "ab", "3", 21, 10)
    assert db.scan_by_prefix_at("k", "a", 25) == ["ab(3)"]
    assert db.get("k", "ab") == "3"           # level-1 call at the latest timestamp


@pytest.mark.level4
def test_backup_restore():
    db = InMemoryDB()
    db.set_at_with_ttl("k", "a", "1", 1, 10)   # expires at 11
    db.set_at("k", "b", "2", 2)
    db.set_at("j", "c", "3", 3)
    assert db.backup(5) == 2                  # a has 6 left at backup
    db.delete_at("k", "b", 6)
    db.set_at("j", "c", "9", 7)
    assert db.backup(8) == 2
    db.restore(20, 6)                         # back to the t=5 snapshot
    assert db.get_at("k", "b", 20) == "2"
    assert db.get_at("j", "c", 20) == "3"
    assert db.get_at("k", "a", 25) == "1"     # 6 left from t=20: visible until 26
    assert db.get_at("k", "a", 26) is None
    assert db.backup(30) == 2
