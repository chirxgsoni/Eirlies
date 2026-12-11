import ast
import glob
import os
import json

def get_codegraph():
    py_files = glob.glob("**/*.py", recursive=True)
    py_files = [f for f in py_files if "venv" not in f and ".agents" not in f and not f.startswith("scratch")]
    
    graph = {
        "files": {},
        "cogs": {},
        "database_tables": set(),
        "database_calls": {},
        "cross_file_dependencies": {}
    }
    
    for fpath in py_files:
        with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
            
        tree = ast.parse(content, filename=fpath)
        
        file_imports = []
        file_classes = []
        file_functions = []
        db_queries = []
        
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for n in node.names:
                    file_imports.append(n.name)
            elif isinstance(node, ast.ImportFrom):
                mod = node.module or ""
                for n in node.names:
                    file_imports.append(f"{mod}.{n.name}")
            elif isinstance(node, ast.ClassDef):
                file_classes.append(node.name)
                # Check Cog
                for base in node.bases:
                    base_str = ast.unparse(base) if hasattr(ast, "unparse") else ""
                    if "Cog" in base_str:
                        graph["cogs"][node.name] = {
                            "file": fpath,
                            "methods": [n.name for n in node.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
                        }
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                file_functions.append(node.name)
            elif isinstance(node, ast.Call):
                call_code = ast.unparse(node) if hasattr(ast, "unparse") else ""
                if "execute(" in call_code or "executemany(" in call_code:
                    if node.args:
                        sql_str = ast.unparse(node.args[0]) if hasattr(ast, "unparse") else ""
                        db_queries.append(sql_str)
                        # Extract table names
                        import re
                        matches = re.findall(r'(?:FROM|INTO|UPDATE|TABLE)\s+([a-zA-Z0-9_]+)', sql_str, re.IGNORECASE)
                        for m in matches:
                            graph["database_tables"].add(m)
                            
        graph["files"][fpath] = {
            "imports": file_imports,
            "classes": file_classes,
            "functions": file_functions,
            "queries_count": len(db_queries)
        }
        graph["database_calls"][fpath] = db_queries
        
    return graph

g = get_codegraph()
print(f"Total Files Mapped: {len(g['files'])}")
print(f"Total Cogs Identified: {len(g['cogs'])}")
for cog, data in g['cogs'].items():
    print(f"  - Cog: {cog} (File: {data['file']}, Methods: {len(data['methods'])})")

print(f"\nTotal Database Tables Identified across codebase: {len(g['database_tables'])}")
for table in sorted(list(g['database_tables'])):
    print(f"  - {table}")
