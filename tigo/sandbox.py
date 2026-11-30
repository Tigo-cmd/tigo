"""Capability pattern matching for the `allow` sandbox (shell argv, workspace paths, network hosts).

Shell patterns are matched token-by-token against the final argv, never against a raw string:

    allow sh("git diff --cached")   exactly `git diff --cached`
    allow sh("git diff *")          `git diff` plus exactly one positional argument
    allow sh("git log **")          `git log` plus zero or more positional arguments
    allow sh("git log --format=*")  glob tokens match within a single argument

An argument that starts with `-` (an option) only matches a pattern token that itself starts with
`-`. Wildcards (`*`, `**`, `ref*`) therefore never admit injected flags such as `--output=/etc/x`.
"""
import fnmatch, shlex
from urllib.parse import urlparse

REST = "**"


def parse_sh_pattern(pattern: str) -> list[str]:
    """Split and validate a shell allow-pattern. Raises ValueError with a user-facing reason."""
    try:
        tokens = shlex.split(pattern)
    except ValueError as e:
        raise ValueError(f"invalid shell pattern {pattern!r}: {e}") from None
    if not tokens:
        raise ValueError("empty shell pattern")
    if any(t == REST for t in tokens[:-1]):
        raise ValueError(f"'**' may only appear as the last token in shell pattern {pattern!r}")
    if tokens[0] in ("*", REST):
        raise ValueError(f"shell pattern {pattern!r} must start with a fixed command name")
    return tokens


def _token_matches(tok: str, arg: str) -> bool:
    if arg.startswith("-") and not tok.startswith("-"):
        return False
    return fnmatch.fnmatchcase(arg, tok)


def sh_argv_allowed(pattern: str, argv: list[str]) -> bool:
    try:
        tokens = parse_sh_pattern(pattern)
    except ValueError:
        return False
    rest = tokens[-1] == REST
    fixed = tokens[:-1] if rest else tokens
    if len(argv) < len(fixed) or (not rest and len(argv) != len(fixed)):
        return False
    if not all(_token_matches(t, a) for t, a in zip(fixed, argv)):
        return False
    return all(not a.startswith("-") for a in argv[len(fixed):])


def legacy_sh_hint(pattern: str) -> str:
    """Hint for pre-0.3 string-glob patterns like `git diff*` that no longer admit extra arguments."""
    if pattern.endswith("*") and not pattern.endswith((" *", " **")):
        return f" (hint: shell patterns now match argv tokens; did you mean {pattern.rstrip('*').rstrip() + ' **'!r}?)"
    return ""


def fs_path_allowed(pattern: str, rel_path: str) -> bool:
    """`rel_path` must already be resolved and relative to the workspace root."""
    pat = pattern[2:] if pattern.startswith("./") else pattern
    return fnmatch.fnmatchcase(rel_path, pat)


def http_host(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError(f"only http(s) URLs are allowed, got scheme {parsed.scheme!r}")
    if not parsed.hostname:
        raise ValueError(f"URL has no host: {url!r}")
    return parsed.hostname.lower()


def net_host_allowed(pattern: str, host: str) -> bool:
    return fnmatch.fnmatchcase(host.lower(), pattern.lower())
