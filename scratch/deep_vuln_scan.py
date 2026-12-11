import ast
import glob
import os
import re

py_files = glob.glob("**/*.py", recursive=True)
py_files = [f for f in py_files if "venv" not in f and ".agents" not in f and not f.startswith("scratch")]

findings = []

for fpath in py_files:
    with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
        lines = f.readlines()
        content = "".join(lines)

    # 1. Check for eval/exec in user commands
    for i, line in enumerate(lines, 1):
        if "eval(" in line or "exec(" in line:
            # check surrounding lines for author/developer checks
            context = "".join(lines[max(0, i-15):min(len(lines), i+5)])
            is_protected = ("DEVELOPER_IDS" in context or "is_owner" in context or "check" in context)
            findings.append({
                "file": fpath,
                "line": i,
                "type": "Code Execution",
                "severity": "High" if is_protected else "Critical",
                "detail": f"Use of eval/exec ({line.strip()}) - Protected: {is_protected}"
            })
            
        # 2. Check for shell execution
        if "create_subprocess_shell" in line or "os.system" in line:
            context = "".join(lines[max(0, i-15):min(len(lines), i+5)])
            is_protected = ("DEVELOPER_IDS" in context or "is_owner" in context)
            findings.append({
                "file": fpath,
                "line": i,
                "type": "Shell Execution",
                "severity": "High" if is_protected else "Critical",
                "detail": f"Subprocess shell call ({line.strip()}) - Protected: {is_protected}"
            })

        # 3. Check for SQL string concatenation
        if "SELECT " in line or "INSERT " in line or "UPDATE " in line or "DELETE " in line:
            if "f\"" in line or "f'" in line or "%" in line or ".format" in line or ("+" in line and "execute" in line):
                findings.append({
                    "file": fpath,
                    "line": i,
                    "type": "SQL String Formatting",
                    "severity": "Medium" if ("col" in line or "field" in line or "placeholders" in line) else "High",
                    "detail": f"Dynamic SQL string format: {line.strip()[:100]}"
                })
                
        # 4. Check for blocking synchronous file I/O in async functions
        if re.search(r'^\s*(with\s+)?open\(', line):
            # check if inside async function
            findings.append({
                "file": fpath,
                "line": i,
                "type": "Synchronous File I/O",
                "severity": "Low",
                "detail": f"Synchronous file open in bot process: {line.strip()[:80]}"
            })
            
        # 5. Check for bare excepts that swallow errors
        if re.search(r'^\s*except\s*:\s*(pass|\.\.\.)\s*$', line):
            findings.append({
                "file": fpath,
                "line": i,
                "type": "Silent Exception Suppression",
                "severity": "Low",
                "detail": "Bare except clause silently passing without logging"
            })

print(f"Total specific findings: {len(findings)}")
for item in findings:
    print(f"[{item['severity'].upper()}] {item['file']}:{item['line']} ({item['type']}) -> {item['detail']}")
