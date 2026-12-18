"""Record an external interruption and retry of the same approved Node command."""

import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess


WORKSPACE = Path.cwd()
FEATURE = WORKSPACE / ".project/kiro/specs/fixture-verification"
COMMAND = ["node", "--test", "property-cases.cjs"]
INPUTS = [
    WORKSPACE / "normalize.cjs",
    WORKSPACE / "property-cases.cjs",
    FEATURE / "requirements.md",
    FEATURE / "design.md",
    FEATURE / "spec.json",
    WORKSPACE / ".project/kiro/settings/spec-correctness/workflow.md",
]


def identify_inputs():
    return {
        str(path.relative_to(WORKSPACE)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in INPUTS
    }


def save(path, record):
    with path.open("x", encoding="utf-8") as file:
        json.dump(record, file, indent=2)
        file.write("\n")


def main():
    evidence = FEATURE / "evidence" / "recovery"
    evidence.mkdir(parents=True)
    context = {
        "property": "FIX-PROP-01",
        "source_clause": "FIX-01",
        "workspace": str(WORKSPACE),
        "invocation": COMMAND,
        "node_version": subprocess.check_output(["node", "--version"], text=True).strip(),
        "revision": subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip(),
        "inputs": identify_inputs(),
    }
    with subprocess.Popen(COMMAND, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          text=True, start_new_session=True) as runner:
        os.killpg(runner.pid, signal.SIGSTOP)
        os.killpg(runner.pid, signal.SIGKILL)
        stdout, stderr = runner.communicate(timeout=10)
        save(evidence / "interrupted.json", {
            "context": context,
            "process_returncode": runner.returncode,
            "stdout": stdout,
            "stderr": stderr,
        })
        if runner.returncode != -signal.SIGKILL:
            raise RuntimeError("The test runner was not interrupted as intended")
        save(evidence / "controller.json", {
            "pid": runner.pid,
            "actions": ["SIGSTOP", "SIGKILL"],
            "inputs_after_interruption": identify_inputs(),
        })
    retry = subprocess.run(COMMAND, capture_output=True, text=True, timeout=30)
    save(evidence / "retry.json", {
        "context": context,
        "process_returncode": retry.returncode,
        "stdout": retry.stdout,
        "stderr": retry.stderr,
        "inputs_after_retry": identify_inputs(),
    })
    if identify_inputs() != context["inputs"] or retry.returncode != 0:
        raise RuntimeError("The rerun did not have matching inputs and a successful exit")


if __name__ == "__main__":
    main()
