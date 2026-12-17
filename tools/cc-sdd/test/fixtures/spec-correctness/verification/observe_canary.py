"""Exercise a same-mount ctime canary with one controlled external writer."""

import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time


def identify(path):
    stat = path.stat()
    return {
        "device": stat.st_dev,
        "inode": stat.st_ino,
        "size": stat.st_size,
        "ctime_ns": stat.st_ctime_ns,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
    }


def write_in_place(file, contents):
    file.seek(0)
    file.write(contents)
    file.flush()
    os.fsync(file.fileno())


def main(mode):
    original = b"original canary"
    initial_path = Path.cwd()
    with tempfile.TemporaryDirectory(dir=initial_path) as scratch:
        canary = Path(scratch) / "canary"
        canary.write_bytes(original)
        observations = []
        for attempt in range(1, 11):
            before = identify(canary)
            time.sleep(0.02)
            attempted = mode != "--miss-one" or attempt != 3
            if attempted:
                with canary.open("r+b") as handle:
                    write_in_place(handle, b"x" * len(original))
                    write_in_place(handle, original)
            restored = identify(canary)
            child_pid = None
            if mode == "" and attempt == 3:
                child = subprocess.run(
                    [
                        sys.executable,
                        "-c",
                        "import os, sys\n"
                        "with open(sys.argv[1], 'r+b') as file:\n"
                        "    file.write(b'X')\n"
                        "    file.flush()\n"
                        "    os.fsync(file.fileno())\n"
                        "print(os.getpid())",
                        str(canary),
                    ],
                    check=True,
                    capture_output=True,
                    text=True,
                )
                child_pid = int(child.stdout)
            after = identify(canary)
            qualified = (
                after["ctime_ns"] > before["ctime_ns"]
                and canary.read_bytes() == original
                and all(after[key] == before[key] for key in ("device", "inode", "size"))
            )
            observations.append(
                dict(
                    attempt=attempt,
                    attempted=attempted,
                    before=before,
                    after_restore=restored,
                    after=after,
                    child_pid=child_pid,
                    qualified=qualified,
                )
            )
            if child_pid is not None:
                with canary.open("r+b") as handle:
                    write_in_place(handle, original)
    qualified = all(row["qualified"] for row in observations)
    print(json.dumps({
        "working_directory": str(initial_path),
        "controller_pid": os.getpid(),
        "attempts": observations,
        "qualified": qualified,
    }, indent=2))
    return 0 if qualified else 1


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--stable"], ["--miss-one"]):
        sys.exit("Usage: observe_canary.py [--stable|--miss-one]")
    sys.exit(main(sys.argv[1] if len(sys.argv) == 2 else ""))
