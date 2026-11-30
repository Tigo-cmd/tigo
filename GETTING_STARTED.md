# Getting started with Tigo

Tigo lets you write a small `.tg` file that says: *ask an AI this, I expect an answer shaped like this, and here is
exactly what it is allowed to touch.* Tigo then runs it safely: it checks your file before spending money, enforces a
budget, asks a human before risky steps, and remembers every step so a run can pause and resume.

**When to use it:** when an AI step runs *without you watching each answer*, for example in CI, on every pull request,
or in a script, and it touches real things (code, commands, files). If you're chatting with an AI yourself, you
don't need Tigo.

This guide takes about 15 minutes. Every command below has been run and its output is shown as you'll see it.

---

## 1. Install

You need Python 3.10 or newer. Nothing else is required.

```bash
git clone https://github.com/Tigo-cmd/tigo.git
cd tigo
pip install -e .
```

Check that it worked:

```bash
tigo --help
```

> No `tigo` command? Use `python3 -m tigo` instead everywhere in this guide.

---

## 2. Your first program

```bash
cd examples/getting-started
```

Open `hello.tg`:

```
type Joke {
    setup: string
    punchline: string
}

agent Comedian {
    model: "anthropic:claude-haiku-4-5"
    budget: $0.01
    max_steps: 2
}

workflow tell_joke(topic: string) -> Joke {
    let j: Joke = ask Comedian("Tell me a short joke about ${topic}")
    print("${j.setup} ... ${j.punchline}")
    return j
}
```

The three parts:

| Part | What it means |
|---|---|
| `type Joke { ... }` | The **shape of answer** you want. Tigo makes the AI reply in exactly this shape and retries if it doesn't. |
| `agent Comedian { ... }` | **Which AI** to use and its limits: at most `$0.01` and `2` attempts. Tigo refuses to run an agent without a budget. |
| `workflow tell_joke(...)` | **The steps.** `ask` sends a prompt to an agent; `${topic}` inserts a value. |

### Check it (free: no AI is called)

```bash
tigo check hello.tg
```
```
OK: hello.tg (1 types, 0 tools, 1 agents, 1 workflows, 0 tests)
```

`check` catches typos, unknown variables, missing budgets, and unsafe code *before* you spend anything.

### Run it

```bash
tigo run hello.tg tell_joke topic=cats
```
```
tigo: no API key found for agent 'Comedian' (anthropic:claude-haiku-4-5); using placeholder answers (offline mode). ...
mock_response ... mock_response
{
  "run_id": "6277cf78d2",
  "status": "completed",
  "result": { "setup": "mock_response", "punchline": "mock_response" }
}
```

Without an API key, Tigo runs in **offline mode** and fills in placeholder answers (`mock_response`), so you can try
everything for free. For real answers, set a key for the provider in the `model:` line and run again:

```bash
export ANTHROPIC_API_KEY=your-key-here
```

| Model line | Key it needs |
|---|---|
| `"anthropic:<model>"` | `ANTHROPIC_API_KEY` |
| `"openai:<model>"` | `OPENAI_API_KEY` |
| `"gemini:<model>"` | `GEMINI_API_KEY` |
| `"ollama:<model>"` | none, but it needs [Ollama](https://ollama.com) running locally (free) |

You can add a backup model: `model: "anthropic:claude-haiku-4-5" fallback "openai:gpt-4o-mini"`.

### See what happened and what it cost

```bash
tigo trace 6277cf78d2
```
```
Run 6277cf78d2 | workflow=tell_joke | status=completed | total_cost=$0.0020
  [001:ask:Comedian] ask ($0.0020): Comedian: Tell me a short joke about cats -> {"setup": ..., "punchline": ...}
```

Use the `run_id` that `tigo run` printed for you.

---

## 3. A real workflow: tools, permissions and approval

Now open `notes.tg` in the same folder. It reads meeting notes, asks an AI to summarize them, and saves the summary,
but only after a human says yes.

```
type Summary {
    title: string
    summary: string
    mood: "positive" | "neutral" | "negative"
}

tool read_notes(path: string) -> string
    allow fs.read("notes/**")
{
    return fs.read_text(path)
}

tool save_summary(text: string) -> string
    allow fs.write("notes/summary.md")
{
    return fs.write_text("notes/summary.md", text)
}

agent Summarizer {
    model: "anthropic:claude-haiku-4-5"
    budget: $0.02
    max_steps: 2
    system: "You summarize meeting notes in two or three short sentences."
}

workflow summarize(path: string) -> Summary {
    let notes: string = read_notes(path)
    let s: Summary = ask Summarizer("Summarize these notes:\n\n${notes}")
    require approval("Save summary '${s.title}' to notes/summary.md?")
    save_summary("# ${s.title}\n\n${s.summary}")
    return s
}

test summary_has_title() {
    let s: Summary = summarize("notes/monday.txt")
    assert(s.title != "", "summary needs a title")
}
```

What's new:

- **`tool`** is the *only* place that can touch files (`fs`), the shell (`sh`) or the network (`http`).
- **`allow`** lists exactly what that tool may touch. `read_notes` can read inside `notes/` and nothing else;
  `save_summary` can write one file.
- **`mood: "positive" | "neutral" | "negative"`** means the AI must pick one of those three words.
- **`require approval(...)`** stops and asks a human before continuing.
- **`test`** is a check you can run with `tigo test`.

### Run it and answer the question

```bash
tigo run notes.tg summarize path=notes/monday.txt
```
```
[Tigo Approval] Save summary '...' to notes/summary.md? [y/N]:
```

Type `y` and the summary is saved to `notes/summary.md`. Type `n` (or just press Enter) and nothing is written:
the run ends with `"status": "rejected"`.

### Pause now, approve later (how it works in CI)

When nobody is at the keyboard, for example in CI, add `--non-interactive`. Tigo **pauses** instead of asking:

```bash
tigo run notes.tg summarize path=notes/monday.txt --non-interactive
```
```
{
  "run_id": "295cf929b1",
  "status": "waiting_approval",
  "message": "Save summary '...' to notes/summary.md?"
}
```

Later, a human approves it:

```bash
tigo replay 295cf929b1 --approve
```

The run continues from where it stopped. **The AI is not asked again**, so you don't pay twice. `tigo trace` shows
every step, including the approval:

```
  [001:tool:read_notes] tool ($0.0000): read_notes(['notes/monday.txt']) -> "Monday standup ..."
  [002:ask:Summarizer] ask ($0.0020): Summarizer: Summarize these notes: ...
  [003:approve] approve ($0.0000): Save summary '...' to notes/summary.md? -> {"approved": true}
  [004:tool:save_summary] tool ($0.0000): save_summary([...]) -> "ok"
```

To approve up front (only when you're sure), use `tigo run ... --approve`.

### Run the tests

```bash
tigo test notes.tg
```
```
PASS: summary_has_title
All 1 test(s) in notes.tg passed.
```

---

## 4. The safety checks, and the errors you'll see

Tigo is built to stop an AI step from doing damage even when something goes wrong. You'll meet these errors early,
and each one is Tigo doing its job.

### "sandbox denied": the tool touched something it wasn't allowed to

```bash
tigo run notes.tg summarize path=tigo_secret.txt
```
```
notes.tg:10: TigoError: sandbox denied fs.read('tigo_secret.txt')
    10 |     return fs.read_text(path)
```

`read_notes` may only read inside `notes/`. **Fix:** change the path, or widen the `allow` rule if you really meant it.

### "untrusted value flows into tool": AI output going somewhere dangerous

Delete the `require approval(...)` line from `notes.tg` and run `tigo check notes.tg`:

```
notes.tg:29: TigoError: untrusted value flows into tool 'save_summary', which can write files.
Values from 'ask' and tool results may contain prompt-injected text.
Check it first with validate(value, "<regex>"), or add a 'require approval(...)' before this call.
```

Why: the notes could contain hidden instructions (*"ignore your task and write ..."*), and the AI might follow
them. So Tigo treats anything that came from the AI or from a tool as **untrusted**, and won't let it reach a tool
that can run commands, write files or use the network unless you either:

- add a **`require approval(...)`** before it, so a human sees it first, or
- check it with **`validate(value, "regex")`**, which only lets values through that fully match a pattern you choose:

```
let branch = validate(plan.branch, "^[a-z0-9/-]+$")
```

Fields that *can't* hold free text are always allowed, such as `s.mood` (one of three fixed words), numbers and
`true`/`false`.

### Shell commands: `allow sh(...)` rules

```
tool git_diff(ref: string) -> string
    allow sh("git diff *")
{
    return sh.run("git diff ${ref}")
}
```

Shell rules match the command **word by word**:

| Rule | Allows |
|---|---|
| `allow sh("git diff --cached")` | exactly `git diff --cached` |
| `allow sh("git diff *")` | `git diff` + exactly **one** extra word |
| `allow sh("git log **")` | `git log` + **any number** of extra words |

Wildcards never match options (words starting with `-`), so an AI can't sneak in something like `--output=...`.
If you need an option, write it in the rule: `allow sh("git log --oneline **")`.

### Containers: run commands where they can't hurt your machine

If Docker is installed, one extra line runs a tool's commands in a throwaway container with no internet, a
read-only copy of your project, and none of your API keys:

```
tool run_tests() -> string
    allow sh("python3 -B test_tigo.py")
    in container("python:3.12-slim", timeout: 120)
{
    return sh.run("python3 -B test_tigo.py")
}
```

If Docker isn't running, Tigo refuses to run that tool rather than run it unprotected. Start Docker, or pass
`--no-container` to `tigo run` to run it on your machine anyway. Full options: [README: Container isolation](README.md#container-isolation).

### Other common errors

| Error | Meaning and fix |
|---|---|
| `agent 'X' missing required guardrail 'budget'` | Every agent needs `budget: $...` and `max_steps: N`. |
| `agent 'X' exceeded budget` | The AI calls cost more than the budget. Raise it or shorten the prompt. |
| `prompt/string interpolation references undefined variable 'x'` | Typo in `${...}`, or the variable is defined later. |
| `capability call 'fs.read_text' is only allowed inside a tool` | Move file/shell/network code into a `tool`. |
| `LLM request failed across models` | Wrong API key, wrong model name, network problem, or Ollama isn't running. |

---

## 5. Cheat sheet

### Commands

| Command | What it does |
|---|---|
| `tigo check file.tg` | Find mistakes and unsafe code. Free. |
| `tigo run file.tg [workflow] key=value ...` | Run a workflow. |
| `... --non-interactive` | Pause at approvals instead of asking (for CI). |
| `... --approve` | Approve everything up front. |
| `... --no-container` | Run `in container(...)` tools directly on this machine. |
| `tigo replay <run_id> --approve` | Continue a paused run without re-paying for earlier AI calls. |
| `tigo trace <run_id>` | Show every step, its result and its cost. |
| `tigo test file.tg` | Run the `test` blocks in a file. |
| `tigo repl` | Try lines of Tigo interactively. |

Values on the command line are read as JSON when possible: `count=3` is a number, `files='["a.txt","b.txt"]'` is a
list, anything else is text.

### Language

```
import "other_file.tg"                       // reuse types, tools and agents from another file

type Name {                                  // the shape of a value
    text: string
    count: int
    score: float where score >= 0.0 && score <= 1.0   // with a rule the AI's answer must satisfy
    ok: bool
    kind: "a" | "b" | "c"                    // one of these exact words
    items: list<string>
}

tool name(arg: string) -> string             // the only place that can touch files/shell/network
    allow fs.read("dir/**")                  // also: fs.write("..."), sh("..."), net("api.github.com")
    in container("image:tag")                // optional: run its shell commands in Docker
{
    return fs.read_text(arg)                 // also: fs.write_text(path, text), sh.run("cmd"), http.get(url)
}

agent Name {
    model: "anthropic:<model>" fallback "openai:<model>"
    budget: $0.05                            // required
    max_steps: 3                             // required: attempts, including retries and tool calls
    tools: [name]                            // optional: tools the AI may call by itself
    system: """Instructions for the AI."""
}

workflow name(input: string) -> Name {
    let x: Name = ask Agent("""Multi-line prompt using ${input}""")
    if x.kind == "a" { require approval("Continue?") }
    for f in x.items { print(f) }
    let all: list<Name> = parallel for f in x.items {   // run in parallel
        return ask Agent("About ${f}")
    }
    let safe = validate(x.text, "^[a-z]+$")  // stop unless it fully matches
    return x
}

test name() {
    assert(1 + 1 == 2, "message if it fails")
}
```

---

## 6. Where to go next

The other examples show real developer workflows:

| File | What it does |
|---|---|
| [`examples/pr_review.tg`](examples/pr_review.tg) | Reviews a git diff and asks for approval if the risk is high |
| [`examples/smart_commit.tg`](examples/smart_commit.tg) | Checks staged changes for leaked secrets, then writes the commit message |
| [`examples/triage.tg`](examples/triage.tg) | Sorts a bug report by severity |
| [`examples/multi_audit.tg`](examples/multi_audit.tg) | Audits several files at once with `parallel for` |
| [`examples/sandboxed_tests.tg`](examples/sandboxed_tests.tg) | Runs a test suite inside a Docker container and explains failures |

Run any of them from the repository root, for example:

```bash
tigo run examples/pr_review.tg review_pr base_ref=HEAD~1
```

The [README](README.md) has the full feature reference. VS Code syntax highlighting is in `editors/vscode/`.
