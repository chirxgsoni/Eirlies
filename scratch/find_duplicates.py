import ast
import glob

def find_duplicates():
    py_files = glob.glob("**/*.py", recursive=True)
    py_files = [f for f in py_files if "venv" not in f and ".agents" not in f and not f.startswith("scratch")]
    
    function_defs = {}
    class_defs = {}
    
    for fpath in py_files:
        with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        try:
            tree = ast.parse(content, filename=fpath)
        except Exception:
            continue
            
        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if node.name not in function_defs:
                    function_defs[node.name] = []
                function_defs[node.name].append((fpath, node.lineno))
            elif isinstance(node, ast.ClassDef):
                if node.name not in class_defs:
                    class_defs[node.name] = []
                class_defs[node.name].append((fpath, node.lineno))
                
    print("=== DUPLICATE TOP-LEVEL / METHOD NAMES ACROSS MULTIPLE FILES ===")
    for fname, locs in function_defs.items():
        if len(locs) > 1 and not fname.startswith('__') and not fname.startswith('on_') and fname not in ('interaction_check', 'callback', 'predicate', 'get_embed', 'update_message', 'help', 'setup'):
            files = set(l[0] for l in locs)
            if len(files) > 1:
                print(f"Function '{fname}' defined in {len(files)} files: {', '.join(files)}")
                
    for cname, locs in class_defs.items():
        if len(locs) > 1:
            files = set(l[0] for l in locs)
            if len(files) > 1:
                print(f"Class '{cname}' defined in {len(files)} files: {', '.join(files)}")

find_duplicates()
