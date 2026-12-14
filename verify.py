"""Verify the release against its frozen SHA-256 inventory."""
import hashlib
import json
import sys
from pathlib import Path

base = Path(__file__).resolve().parent
root = Path(sys.argv[1]) if len(sys.argv) > 1 else base / "public/walk"
expected = json.loads((base / "v13b-files.json").read_text())
actual = {str(f.relative_to(root)): hashlib.sha256(f.read_bytes()).hexdigest()
          for f in root.rglob("*") if f.is_file() and f.name != ".DS_Store"}
bad = sorted(k for k in actual.keys() | expected.keys() if actual.get(k) != expected.get(k))
if bad:
    sys.exit("Mismatch: " + ", ".join(bad))
print("v13b verified", len(actual))
