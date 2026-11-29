import pytest

from solution import RateLimiter


@pytest.mark.level1
def test_fixed_window():
    r = RateLimiter(2, 10)
    assert [r.allow("a", t) for t in (0, 1, 2)] == [True, True, False]
    assert r.allow("b", 3) is True
    assert r.allow("a", 9) is False
    assert r.allow("a", 10) is True


@pytest.mark.level2
def test_per_client_limits():
    r = RateLimiter(1, 10)
    r.set_limit("vip", 3, 5)
    assert [r.allow("vip", t) for t in (0, 1, 2, 3)] == [True, True, True, False]
    assert r.remaining("vip", 4) == 0
    assert r.remaining("vip", 5) == 3
    assert r.remaining("x", 0) == 1
    r.allow("x", 0)
    assert r.remaining("x", 9) == 0


@pytest.mark.level3
def test_sliding_window():
    r = RateLimiter(2, 10, mode="sliding")
    assert [r.allow("a", t) for t in (0, 5, 9)] == [True, True, False]
    assert r.allow("a", 10) is True      # the t=0 request has left (0 <= 10 - 10)
    assert r.remaining("a", 14) == 0
    assert r.remaining("a", 15) == 1
    f = RateLimiter(2, 10)
    assert [f.allow("a", t) for t in (8, 9, 10, 11)] == [True, True, True, True]


@pytest.mark.level4
def test_token_bucket():
    r = RateLimiter(1, 10)
    r.configure_bucket("a", 4, 0.5)
    assert r.allow("a", 0, cost=3) is True
    assert r.remaining("a", 0) == 1
    assert r.allow("a", 0, cost=2) is False
    assert r.allow("a", 2, cost=2) is True     # 1 + 2*0.5 = 2
    assert r.remaining("a", 100) == 4          # capped at capacity
    assert r.allow("b", 0, cost=2) is False    # fixed window: limit 1, all or nothing
    assert r.allow("b", 0) is True
