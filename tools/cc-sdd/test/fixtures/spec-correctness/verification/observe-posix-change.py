"""Capture regular-file runs and later identity changes in a disposable fixture."""

import json
import os
from pathlib import Path
import subprocess
import sys
import time

from observe_canary import identify, write_in_place


WORKSPACE = Path.cwd()
FEATURE = WORKSPACE / ".project/kiro/specs/fixture-verification"
TEST = WORKSPACE / "property-cases.cjs"
INPUTS = [
    WORKSPACE / "normalize.cjs",
    TEST,
    FEATURE / "requirements.md",
    FEATURE / "design.md",
    FEATURE / "spec.json",
    WORKSPACE / ".project/kiro/settings/spec-correctness/workflow.md",
]
COMMAND = ["node", "--test", "property-cases.cjs"]


def snapshot():
    return {str(path.resolve()): identify(path) for path in INPUTS}


def run():
    before = snapshot()
    time.sleep(0.02)
    test = subprocess.run(COMMAND, capture_output=True, text=True, timeout=30)
    after = snapshot()
    if before != after or test.returncode != 0:
        raise RuntimeError("The baseline execution did not pass with stable inputs")
    return dict(command=COMMAND, before=before, after=after, stdout=test.stdout,
                stderr=test.stderr, exit_status=test.returncode)


def main():
    if any(path.is_symlink() or path != path.resolve() for path in INPUTS):
        raise RuntimeError("This regular-file probe requires symlink-free paths")
    evidence = FEATURE / "evidence" / "changed-input"
    evidence.mkdir(parents=True)
    canary = subprocess.run(
        [sys.executable, str(Path(__file__).with_name("observe_canary.py")), "--stable"],
        text=True,
        capture_output=True,
        check=True,
    )
    (evidence / "canary.json").write_text(canary.stdout, encoding="utf-8")
    baseline = run()
    original = TEST.read_bytes()
    with TEST.open("r+b") as handle:
        write_in_place(handle, b"x" * len(original))
        write_in_place(handle, original)
    after_restore = snapshot()
    after_restore_run = run()
    replacement = TEST.with_suffix(".replacement")
    with replacement.open("xb") as handle:
        handle.write(original)
    os.replace(replacement, TEST)
    after_replacement = snapshot()
    test_path = str(TEST)
    if (
        baseline["after"][test_path]["sha256"] != after_restore[test_path]["sha256"]
        or baseline["after"][test_path]["ctime_ns"] == after_restore[test_path]["ctime_ns"]
        or after_restore_run["after"][test_path]["sha256"] != after_replacement[test_path]["sha256"]
        or after_restore_run["after"][test_path]["inode"] == after_replacement[test_path]["inode"]
    ):
        raise RuntimeError("The planned identity-only changes were not observed")
    with (evidence / "input-changes.json").open("x", encoding="utf-8") as file:
        json.dump({
            "fixture_revision": subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip(),
            "node_version": subprocess.check_output(["node", "--version"], text=True).strip(),
            "workspace": str(WORKSPACE),
            "baseline": baseline,
            "after_write_and_restore": after_restore,
            "after_write_and_restore_run": after_restore_run,
            "after_same_bytes_replacement": after_replacement,
        }, file, indent=2)
        file.write("\n")


if __name__ == "__main__":
    main()
