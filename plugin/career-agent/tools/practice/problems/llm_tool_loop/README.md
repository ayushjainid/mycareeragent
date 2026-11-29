# LLM tool loop (4 levels, 90 minutes)

Implement `Agent` in `solution.py`: the loop at the heart of every AI agent. The "model" is any
callable that takes the message list and returns either `{"type": "final", "text": str}` or
`{"type": "tool", "name": str, "args": dict}`. Tests use scripted models; no API keys.

## Level 1: the loop
- `Agent(model, tools, max_steps=10)`: `tools` maps names to Python callables.
- `run(user_message) -> str`: start with `[{"role": "user", "content": user_message}]`; call the model;
  on a tool call, run `tools[name](**args)`, append `{"role": "tool", "name": name, "content": str(result)}`
  and call the model again; on a final answer, return its text. After `max_steps` model calls without a
  final answer, return `"STOPPED: step limit"`. Each `run` starts with a fresh message list.

## Level 2: errors go back to the model
- Unknown tool: append a tool message with content `"ERROR: unknown tool <name>"`.
- A tool that raises (including bad arguments): content `"ERROR: <ExceptionType>: <message>"`.
- The model sees the error and may recover; the loop never crashes.

## Level 3: retries, budget and a trace
- An exception with a truthy `retryable` attribute is retried up to 2 more times before it's reported as an error.
- `Agent(..., max_tool_calls=20)`: every tool execution (retries included) counts; once the budget is
  spent, `run` returns `"STOPPED: tool budget"` without calling the tool.
- `trace() -> list[tuple[str, str]]`: for the last run, in order, `("model", "tool")`/`("model", "final")`
  for each model reply and `("tool", name)` for each tool execution (each retry too).

## Level 4: evaluation
- `evaluate(cases) -> dict` where each case is `{"input": str, "expect_contains": str, "expect_tools": [names]}`.
  Return `{"passed": int, "failed": [inputs], "tool_accuracy": float}`: a case passes if the final text
  contains `expect_contains` (case-insensitive); tool accuracy is the share of cases whose set of tool
  names called equals the set expected. Round to 2 decimals.
