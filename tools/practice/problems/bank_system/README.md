# Bank system (4 levels, 90 minutes)

Implement `Bank` in `solution.py`. Every method takes a `timestamp` (milliseconds, strictly
increasing across calls). Amounts are integers. Run
`python tools/practice/practice.py test <workspace> --level N`.

## Level 1: accounts
- `create_account(timestamp, account_id) -> bool`: False if it exists.
- `deposit(timestamp, account_id, amount) -> int | None`: new balance, None if no such account.
- `transfer(timestamp, source, target, amount) -> int | None`: source's new balance. None if either
  account is missing, they're the same account, or the source lacks the funds.

## Level 2: top spenders
- `top_spenders(timestamp, n) -> list[str]`: the `n` accounts with the most outgoing money
  (transfers out and payments), as `"id(total)"`, highest first, ties by id ascending. Fewer than
  `n` accounts: return them all.

## Level 3: payments with cashback
- `pay(timestamp, account_id, amount) -> str | None`: withdraw; returns `"payment1"`, `"payment2"`, …
  (one global counter). None if the account is missing or short of funds.
- 2% cashback (rounded down) is credited exactly 86,400,000 ms (24h) after the payment. Process any
  cashback due at or before a call's timestamp before doing anything else in that call.
- `get_payment_status(timestamp, account_id, payment) -> str | None`: `"IN_PROGRESS"` or
  `"CASHBACK_RECEIVED"`; None if the account or payment doesn't exist or isn't that account's.

## Level 4: merges and history
- `merge_accounts(timestamp, account_id_1, account_id_2) -> bool`: fold account 2 into account 1
  (balance, outgoing total, and pending cashback now credits account 1; account 2's payments become
  account 1's). Account 2 stops existing. False if either is missing or they're the same.
- `get_balance(timestamp, account_id, time_at) -> int | None`: the balance at `time_at` (after all
  operations at that time). None if the account didn't exist then.
