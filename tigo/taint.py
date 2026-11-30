"""Untrusted-data (taint) checking: stop AI output and external text from reaching dangerous tools unchecked.

Prompt injection works by smuggling instructions into text the AI reads (a PR diff, an issue, a web
page) so that the AI's *output* carries an attacker's payload. Tigo tracks that at check time:

  Untrusted:  results of `ask`, tool calls, and workflow calls (and anything built from them).
  Trusted:    literals, workflow parameters, and values whose *type* cannot carry free text:
              bool, int, float, string-literal unions like "approve" | "reject", and lists/objects
              made only of those. Types are enforced at runtime, so e.g. `review.decision` is safe
              even though `review` came from the AI, while `review.summary` is not.
  Sinks:      arguments to tools that can run shell commands, write files, or make network requests.

An untrusted value may reach a sink only if it is
  - checked with `validate(value, "regex")` (full match, enforced at runtime), or
  - used after a `require approval(...)` in the same block or an enclosing one (a human signed off).
"""
import re
from .syntax import INTERP_RE, Program, TigoError, TypeRef

SINK_CAPS = {"sh": "run shell commands", "fs.write": "write files", "net": "make network requests"}
SAFE_PRIMITIVES = {"bool", "int", "float", "void", "union"}
COMPARISONS = {"==", "!=", "<", "<=", ">", ">=", "&&", "||"}


def sink_reason(prog: Program, tool_name: str) -> str | None:
    tool = prog.tools.get(tool_name)
    if tool is None:
        return None
    reasons = [SINK_CAPS[cap] for cap, _ in tool.allows if cap in SINK_CAPS]
    return " and ".join(dict.fromkeys(reasons)) or None


def is_safe_type(prog: Program, t: TypeRef | None, _seen: frozenset = frozenset()) -> bool:
    """True if a runtime-validated value of this type cannot carry attacker-chosen free text."""
    if t is None:
        return False
    if t.base in SAFE_PRIMITIVES:
        return True
    if t.base == "list":
        return is_safe_type(prog, t.arg, _seen)
    if t.base in prog.types and t.base not in _seen:
        return all(is_safe_type(prog, ft, _seen | {t.base}) for ft in prog.types[t.base].fields.values())
    return False


class _Ctx:
    def __init__(self, prog: Program, types: dict[str, TypeRef], tainted: set[str], approved: bool, is_tool: bool):
        self.prog, self.types, self.tainted, self.approved, self.is_tool = prog, types, tainted, approved, is_tool

    def child(self) -> "_Ctx":
        return _Ctx(self.prog, dict(self.types), set(self.tainted), self.approved, self.is_tool)

    def type_of(self, e: tuple) -> TypeRef:
        from .checker import check_expr
        return check_expr(self.prog, e, dict(self.types), self.is_tool)


def _interp_expr(path: str, line: int) -> tuple:
    parts = [p.strip() for p in path.strip().split(".")]
    e: tuple = ("var", parts[0], line)
    for p in parts[1:]:
        e = ("attr", e, p, line)
    return e


def _raw_taint(ctx: _Ctx, e: tuple) -> bool:
    kind, line = e[0], e[-1]
    if kind == "lit":
        return False
    if kind == "str":
        return any(is_untrusted(ctx, _interp_expr(p, line)) for p in INTERP_RE.findall(e[1]))
    if kind == "var":
        return e[1] in ctx.tainted
    if kind == "list":
        return any(is_untrusted(ctx, x) for x in e[1])
    if kind == "dict":
        return any(is_untrusted(ctx, x) for x in e[1].values())
    if kind == "binop":
        return e[1] not in COMPARISONS and (is_untrusted(ctx, e[2]) or is_untrusted(ctx, e[3]))
    if kind == "attr":
        return _raw_taint(ctx, e[1])
    if kind == "call":
        return e[1] not in ("print", "assert", "validate")
    return True  # ask, parfor, capability calls (mcall), and anything unknown


def is_untrusted(ctx: _Ctx, e: tuple) -> bool:
    return _raw_taint(ctx, e) and not is_safe_type(ctx.prog, ctx.type_of(e))


def _describe(e: tuple) -> str:
    if e[0] == "var":
        return f"'{e[1]}'"
    if e[0] == "attr":
        inner = _describe(e[1])
        return f"'{inner.strip(chr(39))}.{e[2]}'" if inner.startswith("'") else "value"
    return "value"


def _check_sinks(ctx: _Ctx, e: tuple) -> None:
    """Visit every sub-expression of `e`, raising if an untrusted value reaches a sink tool unapproved."""
    kind, line = e[0], e[-1]
    if kind == "call":
        fn, args = e[1], e[2]
        for a in args:
            _check_sinks(ctx, a)
        if fn == "validate":
            if len(args) != 2 or args[1][0] != "str" or INTERP_RE.search(args[1][1]):
                raise TigoError(f'Line {line}: validate() takes a value and a fixed regex string, e.g. validate(x, "^[a-z0-9-]+$")')
            try:
                re.compile(args[1][1])
            except re.error as err:
                raise TigoError(f"Line {line}: validate() has an invalid regex: {err}") from None
        reason = sink_reason(ctx.prog, fn)
        if reason and not ctx.approved:
            for a in args:
                if is_untrusted(ctx, a):
                    raise TigoError(
                        f"Line {line}: untrusted {_describe(a)} flows into tool {fn!r}, which can {reason}. "
                        f"Values from 'ask' and tool results may contain prompt-injected text. "
                        f'Check it first with validate(value, "<regex>"), or add a \'require approval(...)\' before this call.'
                    )
    elif kind in ("list",):
        for x in e[1]:
            _check_sinks(ctx, x)
    elif kind == "dict":
        for x in e[1].values():
            _check_sinks(ctx, x)
    elif kind == "binop":
        _check_sinks(ctx, e[2])
        _check_sinks(ctx, e[3])
    elif kind == "attr":
        _check_sinks(ctx, e[1])
    elif kind == "mcall":
        _check_sinks(ctx, e[1])
        for a in e[3]:
            _check_sinks(ctx, a)
    elif kind == "ask":
        _check_sinks(ctx, e[2])
    elif kind == "parfor":
        _, var, it, body, _ = e
        _check_loop(ctx, var, it, body)


def _check_loop(ctx: _Ctx, var: str, it: tuple, body: list) -> _Ctx:
    _check_sinks(ctx, it)
    sub = ctx.child()
    it_t = ctx.type_of(it)
    elem_t = it_t.arg if it_t.base == "list" else TypeRef("any")
    sub.types[var] = elem_t
    if _raw_taint(ctx, it) and not is_safe_type(ctx.prog, elem_t):
        sub.tainted.add(var)
    else:
        sub.tainted.discard(var)
    _walk(sub, body)
    return sub


def _merge(ctx: _Ctx, *branches: _Ctx) -> None:
    # Blocks share the runtime environment, so a name tainted in any branch stays tainted afterwards.
    for b in branches:
        ctx.tainted |= {n for n in b.tainted if n in ctx.types}


def _walk(ctx: _Ctx, stmts: list) -> None:
    for s in stmts:
        kind = s[0]
        if kind == "let":
            _, name, tref, expr, _ = s
            _check_sinks(ctx, expr)
            typ = tref or ctx.type_of(expr)
            untrusted = _raw_taint(ctx, expr) and not is_safe_type(ctx.prog, typ)
            ctx.types[name] = typ
            (ctx.tainted.add if untrusted else ctx.tainted.discard)(name)
        elif kind == "if":
            _, cond, tb, eb, _ = s
            _check_sinks(ctx, cond)
            t_ctx, e_ctx = ctx.child(), ctx.child()
            _walk(t_ctx, tb)
            _walk(e_ctx, eb)
            _merge(ctx, t_ctx, e_ctx)
        elif kind in ("for", "parfor"):
            _, var, it, body, _ = s
            _merge(ctx, _check_loop(ctx, var, it, body))
        elif kind == "approve":
            _check_sinks(ctx, s[1])
            ctx.approved = True
        elif kind in ("return", "expr"):
            _check_sinks(ctx, s[1])


def check_taint(prog: Program) -> None:
    for wf in list(prog.workflows.values()) + list(prog.tests.values()):
        _walk(_Ctx(prog, dict(wf.params), set(), False, False), wf.body)
    for tool in prog.tools.values():
        # Inside a tool, its parameters may come from anywhere (including the AI via agent tool calls).
        _walk(_Ctx(prog, dict(tool.params), {n for n, _ in tool.params}, False, True), tool.body)
