import ast
import os
import glob
import re

def analyze_codebase():
    py_files = glob.glob("**/*.py", recursive=True)
    py_files = [f for f in py_files if "venv" not in f and ".agents" not in f and not f.startswith("scratch")]
    
    file_info = {}
    
    for fpath in py_files:
        with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        
        try:
            tree = ast.parse(content, filename=fpath)
        except Exception as e:
            file_info[fpath] = {"error": str(e)}
            continue
            
        imports = []
        cogs = []
        commands_list = []
        listeners = []
        sql_queries = []
        potential_vulns = []
        
        # AST walk
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for n in node.names:
                    imports.append(n.name)
            elif isinstance(node, ast.ImportFrom):
                mod = node.module or ""
                for n in node.names:
                    imports.append(f"{mod}.{n.name}")
            elif isinstance(node, ast.ClassDef):
                for base in node.bases:
                    if (isinstance(base, ast.Attribute) and base.attr == "Cog") or (isinstance(base, ast.Name) and "Cog" in base.id):
                        cogs.append(node.name)
            elif isinstance(node, ast.FunctionDef) or isinstance(node, ast.AsyncFunctionDef):
                for deco in node.decorator_list:
                    deco_str = ast.unparse(deco) if hasattr(ast, "unparse") else ""
                    if "command" in deco_str or "hybrid_command" in deco_str or "group" in deco_str:
                        commands_list.append((node.name, node.lineno, deco_str))
                    if "listener" in deco_str or node.name.startswith("on_"):
                        listeners.append((node.name, node.lineno))
            elif isinstance(node, ast.Call):
                call_str = ast.unparse(node.func) if hasattr(ast, "unparse") else ""
                # Check eval/exec
                if call_str in ("eval", "exec", "__import__"):
                    potential_vulns.append(("Dangerous Call", node.lineno, f"{call_str}() call"))
                # Check subprocess / os.system
                if "subprocess" in call_str or "os.system" in call_str or "os.popen" in call_str:
                    potential_vulns.append(("Subprocess/System Call", node.lineno, call_str))
                # Check DB execute calls
                if "execute" in call_str:
                    if node.args:
                        first_arg = node.args[0]
                        arg_code = ast.unparse(first_arg) if hasattr(ast, "unparse") else ""
                        if "%" in arg_code or "f\"" in arg_code or "f'" in arg_code or ".format" in arg_code or "+" in arg_code:
                            sql_queries.append(("Potential SQL Injection / String Formatted SQL", node.lineno, arg_code))
        
        # Regex checks for hardcoded tokens/secrets
        lines = content.splitlines()
        for idx, line in enumerate(lines, 1):
            if re.search(r'(token|secret|password|api_key|auth_token)\s*=\s*["\'][A-Za-z0-9_\-\.]{15,}["\']', line, re.I):
                if "os.getenv" not in line and "os.environ" not in line and "config" not in line:
                    potential_vulns.append(("Hardcoded Secret / Token", idx, line.strip()))
            if re.search(r'open\s*\([^)]*[\'\"]w[\'\"][^)]*\)', line):
                if "users_info" in line or "data.txt" in line:
                    pass
        
        file_info[fpath] = {
            "imports": imports,
            "cogs": cogs,
            "commands": commands_list,
            "listeners": listeners,
            "sql_queries": sql_queries,
            "potential_vulns": potential_vulns,
            "lines": len(lines)
        }
        
    return file_info

info = analyze_codebase()
import json
print(f"Analyzed {len(info)} files.")
for fpath, data in info.items():
    if "error" in data:
        print(f"Error parsing {fpath}: {data['error']}")
    else:
        vulns = len(data['potential_vulns'])
        sqls = len(data['sql_queries'])
        cmds = len(data['commands'])
        cogs = len(data['cogs'])
        if vulns > 0 or sqls > 0 or cogs > 0 or cmds > 0:
            print(f"{fpath} ({data['lines']} lines): Cogs={data['cogs']}, Cmds={cmds}, Vulns={vulns}, FormattedSQL={sqls}")
            if vulns > 0:
                for v in data['potential_vulns']:
                    print(f"   [VULN] L{v[1]}: {v[0]} -> {v[2][:80]}")
            if sqls > 0:
                for s in data['sql_queries']:
                    print(f"   [SQL] L{s[1]}: {s[0]} -> {s[2][:100]}")
