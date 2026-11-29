import pytest

from solution import Bank

DAY = 86_400_000


@pytest.mark.level1
def test_accounts_deposit_transfer():
    b = Bank()
    assert b.create_account(1, "a") is True
    assert b.create_account(2, "a") is False
    assert b.create_account(3, "b") is True
    assert b.deposit(4, "a", 100) == 100
    assert b.deposit(5, "zz", 1) is None
    assert b.transfer(6, "a", "b", 30) == 70
    assert b.transfer(7, "a", "b", 500) is None
    assert b.transfer(8, "a", "a", 1) is None
    assert b.transfer(9, "a", "nope", 1) is None


@pytest.mark.level2
def test_top_spenders():
    b = Bank()
    for i, a in enumerate("abc"):
        b.create_account(i, a)
        b.deposit(10 + i, a, 100)
    b.transfer(20, "a", "b", 40)
    b.transfer(21, "c", "a", 40)
    b.transfer(22, "b", "c", 10)
    assert b.top_spenders(30, 2) == ["a(40)", "c(40)"]
    assert b.top_spenders(31, 5) == ["a(40)", "c(40)", "b(10)"]


@pytest.mark.level3
def test_payments_cashback():
    b = Bank()
    b.create_account(1, "a")
    b.deposit(2, "a", 1000)
    assert b.pay(3, "a", 300) == "payment1"
    assert b.pay(4, "a", 5000) is None
    assert b.get_payment_status(5, "a", "payment1") == "IN_PROGRESS"
    assert b.deposit(3 + DAY - 1, "a", 0) == 700
    assert b.deposit(3 + DAY, "a", 0) == 706
    assert b.get_payment_status(3 + DAY + 1, "a", "payment1") == "CASHBACK_RECEIVED"
    assert b.get_payment_status(3 + DAY + 2, "a", "payment9") is None
    assert b.top_spenders(3 + DAY + 3, 1) == ["a(300)"]


@pytest.mark.level4
def test_merge_and_history():
    b = Bank()
    b.create_account(1, "a")
    b.create_account(2, "b")
    b.deposit(3, "a", 100)
    b.deposit(4, "b", 200)
    assert b.pay(5, "b", 100) == "payment1"
    assert b.merge_accounts(6, "a", "b") is True
    assert b.merge_accounts(7, "a", "b") is False
    assert b.deposit(8, "a", 0) == 200
    assert b.get_payment_status(9, "a", "payment1") == "IN_PROGRESS"
    assert b.deposit(5 + DAY, "a", 0) == 202            # b's cashback lands in a
    assert b.get_balance(5 + DAY + 1, "a", 4) == 100
    assert b.get_balance(5 + DAY + 2, "b", 5) == 100
    assert b.get_balance(5 + DAY + 3, "b", 7) is None    # merged away
    assert b.get_balance(5 + DAY + 4, "zz", 1) is None
