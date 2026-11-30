"""Run a tool's shell commands inside a throwaway, locked-down container (Docker or Podman).

    tool run_tests() -> string
        allow sh("pytest **")
        in container("python:3.12-slim", network: "none", mount: "readonly", memory: "512m", timeout: 60)
    { return sh.run("pytest -q") }

`allow` still decides *what* may run; the container limits *what it can touch*. Defaults are
deny-by-default: no network, workspace mounted read-only at /workspace, read-only root filesystem,
all Linux capabilities dropped, no privilege escalation, capped memory / CPU / processes, and no host
environment variables (so API keys never reach the command).
"""
import os, re, shutil, subprocess, uuid
from dataclasses import dataclass
from pathlib import Path

WORKDIR = "/workspace"
NETWORKS = ("none", "bridge")
MOUNTS = ("readonly", "readwrite", "none")
MEMORY_RE = re.compile(r"^\d+[kmg]?$")
PULL_TIMEOUT = 600


@dataclass(frozen=True)
class ContainerSpec:
    image: str
    network: str = "none"
    mount: str = "readonly"
    memory: str = "512m"
    cpus: float = 1.0
    timeout: int = 60

    @classmethod
    def from_options(cls, image: str, opts: dict) -> "ContainerSpec":
        """Build and validate a spec from parsed `in container(...)` options. Raises ValueError."""
        if not image.strip() or image.startswith("-") or any(c.isspace() for c in image):
            raise ValueError(f"invalid container image {image!r}")
        unknown = set(opts) - {"network", "mount", "memory", "cpus", "timeout"}
        if unknown:
            raise ValueError(f"unknown container option(s): {', '.join(sorted(unknown))}")
        spec = cls(image=image, **opts)
        if spec.network not in NETWORKS:
            raise ValueError(f"container network must be one of {NETWORKS}, got {spec.network!r}")
        if spec.mount not in MOUNTS:
            raise ValueError(f"container mount must be one of {MOUNTS}, got {spec.mount!r}")
        if not isinstance(spec.memory, str) or not MEMORY_RE.match(spec.memory.lower()):
            raise ValueError(f"container memory must look like \"512m\" or \"2g\", got {spec.memory!r}")
        if not isinstance(spec.cpus, (int, float)) or isinstance(spec.cpus, bool) or spec.cpus <= 0:
            raise ValueError(f"container cpus must be a positive number, got {spec.cpus!r}")
        if not isinstance(spec.timeout, int) or isinstance(spec.timeout, bool) or spec.timeout <= 0:
            raise ValueError(f"container timeout must be a positive whole number of seconds, got {spec.timeout!r}")
        return spec


def engine() -> str:
    return os.environ.get("TIGO_CONTAINER_ENGINE", "docker")


def engine_available() -> bool:
    exe = shutil.which(engine())
    if not exe:
        return False
    try:
        return subprocess.run([exe, "info"], capture_output=True, timeout=15).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def docker_argv(spec: ContainerSpec, argv: list[str], workspace: Path, name: str) -> list[str]:
    cmd = [
        engine(), "run", "--rm", "--name", name,
        "--network", spec.network,
        "--memory", spec.memory, "--cpus", str(spec.cpus), "--pids-limit", "256",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--read-only", "--tmpfs", "/tmp:rw,nosuid,size=256m",
        "--env", "HOME=/tmp",
        "--workdir", WORKDIR if spec.mount != "none" else "/tmp",
    ]
    if hasattr(os, "getuid"):
        cmd += ["--user", f"{os.getuid()}:{os.getgid()}"]
    if spec.mount != "none":
        ro = ",readonly" if spec.mount == "readonly" else ""
        cmd += ["--mount", f"type=bind,source={workspace},target={WORKDIR}{ro}"]
    return cmd + ["--", spec.image] + argv


def _ensure_image(image: str) -> None:
    if subprocess.run([engine(), "image", "inspect", image], capture_output=True, timeout=30).returncode == 0:
        return
    pull = subprocess.run([engine(), "pull", "-q", image], capture_output=True, text=True, timeout=PULL_TIMEOUT)
    if pull.returncode != 0:
        raise RuntimeError(f"could not pull image {image!r}: {pull.stderr.strip() or pull.stdout.strip()}")


def run_in_container(spec: ContainerSpec, argv: list[str], workspace: Path) -> subprocess.CompletedProcess:
    """Run argv in a fresh container. Raises RuntimeError on engine failure or timeout."""
    _ensure_image(spec.image)
    name = f"tigo-{uuid.uuid4().hex[:12]}"
    try:
        return subprocess.run(
            docker_argv(spec, argv, workspace, name),
            capture_output=True, text=True, timeout=spec.timeout, check=False,
        )
    except subprocess.TimeoutExpired:
        subprocess.run([engine(), "rm", "-f", name], capture_output=True, timeout=30)
        raise RuntimeError(f"container command timed out after {spec.timeout}s and was killed") from None
