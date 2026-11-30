# Tigo (`.tg`)

A minimal language and durable runtime for safe, typed AI agents—focused on **Developer & DevOps automation** (PR reviews, bug triage, repo tasks, CLI workflows). Zero external dependencies (Python 3 standard library + SQLite).

**New here? Start with [GETTING_STARTED.md](GETTING_STARTED.md)**: a 15-minute walkthrough from install to your first safe AI workflow.

## Features

- **Typed Prompts & Refinement Constraints (`type`, `where`, `ask`, `"""..."""`)**: Multiline prompts return schema-validated objects (including field-level `where` expressions like `risk_score: float where risk_score >= 0.0 && risk_score <= 1.0`) and auto-repair invalid JSON.
- **Multi-Provider Support & Real Token Cost**: Built-in zero-dep HTTP adapters for **OpenAI** (`OPENAI_API_KEY`), **Anthropic** (`ANTHROPIC_API_KEY`), **Google Gemini** (`GEMINI_API_KEY`), and **local Ollama** (`ollama:<model>`, `$0` cost) with automatic `fallback` failover.
- **Compile-Time Verification (`tigo check`)**: Catches undefined `${variables}` inside prompts, missing agent `budget`/`max_steps`, unknown types, and unguarded I/O before spending a single token.
- **Capability Sandboxing (`allow`)**: File, network, and shell I/O (`fs.read_text`, `fs.write_text`, `http.get`, `sh.run`) are blocked outside `tool` definitions and restricted to explicit rules (`allow fs.read("examples/**")`, `allow sh("git diff *")`, `allow net("api.github.com")`). Shell rules match the final argument list token by token: `*` is exactly one argument, a trailing `**` is any number of further arguments, and wildcards never match options (arguments starting with `-`), so an interpolated value cannot inject flags like `--output=...`. File paths are resolved before matching (no `..` aliasing), and `http.get` re-checks the host on every redirect.
- **Prompt-Injection Guard (untrusted-data tracking)**: `tigo check` tracks values from `ask` and tool results as *untrusted* and refuses to let them reach tools that can run shell commands, write files, or use the network — unless they pass `validate(value, "regex")` or come after a `require approval(...)`. See [Untrusted data](#untrusted-data-prompt-injection-guard).
- **Container Isolation (`in container(...)`)**: Run a tool's shell commands in a throwaway Docker/Podman container — no network, read-only workspace, no host environment variables (API keys never reach the command), capped memory/CPU/time. `allow` decides *what* may run; the container limits *what it can touch*. See [Container isolation](#container-isolation).
- **Durable Execution & TTY-Aware Approval (`require approval`)**: Every step is journaled to `.tigo/state.db`. Prompts interactively (`[y/N]`) in a terminal, or pauses durably in CI/`--non-interactive` mode so you can resume via `tigo replay <run_id> --approve` without re-paying for earlier LLM calls.
- **Concurrent Fan-Out (`parallel for`)**: Run multiple `ask` or tool calls concurrently with deterministic result ordering and thread-safe SQLite checkpoint replay (see [examples/multi_audit.tg](examples/multi_audit.tg)).
- **Built-in `.tg` Test Runner (`tigo test`) & Multi-file `import`**: Write `test name() { assert(...) }` directly inside `.tg` files.

## Install & Quick Start

```bash
# Optional: install the 'tigo' CLI command (or run './tigo.py' / 'python3 -m tigo' directly)
pip install -e .

# Static check (0 tokens spent)
python3 -m tigo check examples/pr_review.tg

# Run embedded .tg tests
python3 -m tigo test examples/pr_review.tg
python3 -m tigo test examples/triage.tg

# Run a DevOps PR review workflow (offline synthesis by default, or set ANTHROPIC_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY)
python3 -m tigo run examples/pr_review.tg review_pr base_ref=HEAD

# Inspect step trace & token cost
python3 -m tigo trace <run_id>

# Resume a paused non-interactive run after approval
python3 -m tigo replay <run_id> --approve

# Start interactive REPL
python3 -m tigo repl

# Run Python unit test suite
python3 test_tigo.py -v
```

## Untrusted data (prompt-injection guard)

A PR diff, an issue, or a web page can hide instructions like *"ignore your rules and push to main"*. If the AI obeys,
its **output** carries the attacker's payload. `tigo check` follows that data through your program and stops it at the door:

```
let plan: CommitPlan = ask CommitBot(diff)
do_commit(plan.title)
// ❌ untrusted 'plan.title' flows into tool 'do_commit', which can run shell commands.
//    Check it first with validate(value, "<regex>"), or add a 'require approval(...)' before this call.
```

| | |
|---|---|
| **Untrusted** | results of `ask`, tool calls and workflow calls, and anything built from them (string interpolation, `+`, lists) |
| **Trusted** | literals and workflow parameters |
| **Safe by type** | `bool`, `int`, `float`, string unions like `"approve" \| "reject"`, and lists/objects made only of those. Types are enforced at runtime, so `review.decision` is fine even though `review.summary` is not |
| **Guarded tools** | tools with `allow sh(...)`, `allow fs.write(...)` or `allow net(...)` |

Two ways to pass an untrusted value to a guarded tool:

- `validate(value, "^[a-z0-9/-]+$")` returns the value only if it **fully** matches the regex, and stops the run otherwise.
- A `require approval(...)` earlier in the same block (or an enclosing one) — a human has signed off. Approval inside an `if` does not count after the `if`.

Limits: this checks data flow inside `.tg` code. Tools an agent calls *by itself* during `ask` (its `tools: [...]` list)
are protected by their `allow` rules and `in container(...)`, not by this check, so keep those tools read-only.

## Container isolation

Add `in container(...)` to a tool and its `sh.run` commands run in a fresh, locked-down container instead of on your machine:

```
tool run_test_suite() -> string
    allow sh("python3 -B test_tigo.py")
    in container("python:3.12-slim", network: "none", mount: "readonly", memory: "512m", timeout: 120)
{
    return sh.run("python3 -B test_tigo.py")
}
```

| Option | Default | Values |
|---|---|---|
| `network` | `"none"` | `"none"`, `"bridge"` (internet access) |
| `mount` | `"readonly"` | `"readonly"`, `"readwrite"`, `"none"` — your project at `/workspace` |
| `memory` | `"512m"` | e.g. `"256m"`, `"2g"` |
| `cpus` | `1` | e.g. `0.5`, `2` |
| `timeout` | `60` | seconds; the container is killed when it runs out |

Always on: read-only root filesystem (writable `/tmp` only), all Linux capabilities dropped, no privilege escalation,
a process limit, your user ID, and **no environment variables from your machine**. `allow` rules are still checked first.

Needs Docker running (or `TIGO_CONTAINER_ENGINE=podman`). If it isn't available, Tigo refuses to run the tool rather than
silently running it unprotected; pass `--no-container` to `tigo run`/`tigo replay` to run such tools directly on your machine.
Only shell commands are containerized; `fs.*` and `http.get` keep using their `allow` rules. Try it:
`python3 -m tigo run examples/sandboxed_tests.tg check_tests`.

## Editor Support
VS Code syntax highlighting for `.tg` files is included in `editors/vscode/`.
