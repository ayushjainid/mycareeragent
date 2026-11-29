# Log ingestion service (4 levels, 90 minutes)

Implement `Ingest` in `solution.py`. Lines look like `"<ts>|<service>|<level>|<message>"` with an
integer timestamp in seconds and level one of `DEBUG`, `INFO`, `WARN`, `ERROR`.

## Level 1: parse and count
- `add(line) -> bool`: store a valid line; return False (and store nothing) for a malformed one
  (wrong field count, non-integer timestamp, unknown level, empty service).
- `count(service=None) -> int`: events stored, for one service or all.

## Level 2: queries
- `query(service, start, end, level=None) -> list[str]`: messages with `start <= ts < end`, ordered by
  timestamp, ties in arrival order; optionally one level only.
- `top_services(n) -> list[str]`: `"service(count)"`, most events first, ties by name.

## Level 3: duplicates and late lines
- Lines may arrive out of order; keep `query` ordering by timestamp.
- The same `(service, message)` within 60 seconds of an already stored copy (either direction) is a
  duplicate: `add` returns False and nothing is stored.

## Level 4: error alerts
- `error_rate(service, window, now) -> float`: share of that service's events in `(now - window, now]`
  that are `ERROR`; 0.0 when there are none. Round to 2 decimals.
- `alerts(threshold, window, now) -> list[str]`: services with at least 5 events in the window and an
  error rate at or above `threshold`, as `"service(rate)"`, highest rate first, ties by name.
