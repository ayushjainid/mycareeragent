# Rate limiter (4 levels, 60–90 minutes)

Implement `RateLimiter` in `solution.py`. Times are integer seconds and never decrease. Run
`python tools/practice/practice.py test <workspace> --level N`.

## Level 1: fixed window
- `RateLimiter(limit, window)`: each client gets `limit` requests per window. Windows are aligned:
  `[0, window)`, `[window, 2*window)`, …
- `allow(client, t) -> bool`: True if the request is allowed (and counts), False if not.

## Level 2: per-client limits
- `set_limit(client, limit, window) -> None`: override the default for one client, starting now.
  The client's current count resets.
- `remaining(client, t) -> int`: requests left in the client's current window.

## Level 3: sliding window
- `RateLimiter(limit, window, mode="sliding")`: a request at `t` is allowed if fewer than `limit`
  allowed requests happened in `(t - window, t]`. Fixed mode keeps working as before.
- `remaining` follows the client's mode.

## Level 4: token bucket with costs
- `configure_bucket(client, capacity, refill_per_second) -> None`: switch the client to a token
  bucket that starts full; tokens refill continuously (fractional), never above capacity.
- `allow(client, t, cost=1) -> bool`: spends `cost` tokens if available. Other modes treat `cost`
  as that many requests (all or nothing).
- `remaining(client, t)` for a bucket client returns the whole tokens available.
