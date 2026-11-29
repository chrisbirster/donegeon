#!/usr/bin/env python3
"""Reject numeric continuation names in application Go source.

Versions such as progression_v2.go, Go platform suffixes, tests, SQL migrations,
and fixtures are outside this rule. A filename ending in _NN.go is reserved for
neither platform nor Go version selection and should describe its responsibility.
"""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent.parent
bad = sorted(
    path.relative_to(root)
    for directory in (root / "cmd", root / "internal")
    for path in directory.rglob("*.go")
    if "testdata" not in path.parts and re.search(r"_\d{2,}\.go$", path.name)
)
if bad:
    print("Use descriptive names instead of numeric Go file continuations:", file=sys.stderr)
    for path in bad:
        print(f"  {path}", file=sys.stderr)
    sys.exit(1)
