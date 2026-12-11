import subprocess
import sys
import os

# Run flake8 or python linter to find all undefined variables, syntax errors, and undefined names
result = subprocess.run(
    ["flake8", "--select=F821,F822,F823,F831,E999,E112,E113", "."],
    capture_output=True,
    text=True,
    errors="ignore"
)

print("--- Flake8 Critical Errors (Undefined Variables / Syntax) ---")
print(result.stdout)
if not result.stdout.strip():
    print("No F821/E999 critical errors found.")

# Let's also check for F401 (unused imports) or other F codes
result_all_f = subprocess.run(
    ["flake8", "--select=F", "."],
    capture_output=True,
    text=True,
    errors="ignore"
)
print("--- All Flake8 F Errors ---")
lines = result_all_f.stdout.splitlines()
print(f"Total F issues: {len(lines)}")
for l in lines[:30]:
    print(l)
if len(lines) > 30:
    print(f"... and {len(lines) - 30} more")
