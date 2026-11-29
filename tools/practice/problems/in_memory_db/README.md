# In-memory database (4 levels, 90 minutes)

Implement `InMemoryDB` in `solution.py`. Records are keyed by `key`, each holding `field -> value`
pairs (all strings). Levels unlock in order; each keeps the previous levels' behaviour. Run
`python tools/practice/practice.py test <workspace> --level N`.

## Level 1: basic operations
- `set(key, field, value) -> None`: insert or overwrite.
- `get(key, field) -> str | None`
- `delete(key, field) -> bool`: True if the field existed and was removed. A record with no fields is gone.

## Level 2: scans
- `scan(key) -> list[str]`: the record's fields as `"field(value)"`, sorted by field. Empty list if none.
- `scan_by_prefix(key, prefix) -> list[str]`: same, only fields starting with `prefix`.

## Level 3: timestamps and TTL
Every operation gets a timestamped twin; timestamps only increase.
- `set_at(key, field, value, timestamp)`, `set_at_with_ttl(key, field, value, timestamp, ttl)`:
  the value is visible for `timestamp <= t < timestamp + ttl`.
- `get_at(key, field, timestamp)`, `delete_at(key, field, timestamp) -> bool`,
  `scan_at(key, timestamp)`, `scan_by_prefix_at(key, prefix, timestamp)`: ignore expired fields.
- The level 1–2 methods behave as if called at the latest timestamp seen.

## Level 4: backup and restore
- `backup(timestamp) -> int`: snapshot the database; return the number of non-empty records.
- `restore(timestamp, timestamp_to_restore) -> None`: restore the latest backup taken at or before
  `timestamp_to_restore`. Fields with a TTL keep the TTL they had *remaining* at backup time,
  counted from `timestamp`.
