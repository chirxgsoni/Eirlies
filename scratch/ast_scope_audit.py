import ast
import glob
import os
import builtins

def check_file_scope(fpath):
    with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    
    try:
        tree = ast.parse(content, filename=fpath)
    except Exception as e:
        return [f"SyntaxError: {e}"]
        
    builtin_names = set(dir(builtins))
    # Add discord.py common names
    builtin_names.update(["discord", "commands", "app_commands", "tasks"])
    
    global_names = set(builtin_names)
    undefined_uses = []
    
    # 1. Collect module-level defined names and imports
    for node in tree.body:
        if isinstance(node, ast.Import):
            for n in node.names:
                global_names.add(n.asname or n.name.split('.')[0])
        elif isinstance(node, ast.ImportFrom):
            for n in node.names:
                global_names.add(n.asname or n.name)
        elif isinstance(node, ast.FunctionDef) or isinstance(node, ast.AsyncFunctionDef):
            global_names.add(node.name)
        elif isinstance(node, ast.ClassDef):
            global_names.add(node.name)
        elif isinstance(node, ast.Assign):
            for t in node.targets:
                if isinstance(t, ast.Name):
                    global_names.add(t.id)
                elif isinstance(t, (ast.Tuple, ast.List)):
                    for elt in t.elts:
                        if isinstance(elt, ast.Name):
                            global_names.add(elt.id)
                            
    # Check functions and methods
    class ScopeVisitor(ast.NodeVisitor):
        def __init__(self, globals_set):
            self.globals = set(globals_set)
            self.current_scope_stack = [set(globals_set)]
            self.errors = []
            
        def visit_FunctionDef(self, node):
            # new local scope
            local_scope = set(self.current_scope_stack[-1])
            # add arguments
            for arg in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                local_scope.add(arg.arg)
            if node.args.vararg:
                local_scope.add(node.args.vararg.arg)
            if node.args.kwarg:
                local_scope.add(node.args.kwarg.arg)
                
            self.current_scope_stack.append(local_scope)
            self.generic_visit(node)
            self.current_scope_stack.pop()
            
        def visit_AsyncFunctionDef(self, node):
            self.visit_FunctionDef(node)
            
        def visit_ClassDef(self, node):
            # class scope
            class_scope = set(self.current_scope_stack[-1])
            self.current_scope_stack.append(class_scope)
            self.generic_visit(node)
            self.current_scope_stack.pop()
            
        def visit_Assign(self, node):
            self.generic_visit(node)
            for t in node.targets:
                if isinstance(t, ast.Name):
                    self.current_scope_stack[-1].add(t.id)
                elif isinstance(t, (ast.Tuple, ast.List)):
                    for elt in t.elts:
                        if isinstance(elt, ast.Name):
                            self.current_scope_stack[-1].add(elt.id)
                            
        def visit_AugAssign(self, node):
            self.generic_visit(node)
            if isinstance(node.target, ast.Name):
                self.current_scope_stack[-1].add(node.target.id)

        def visit_For(self, node):
            if isinstance(node.target, ast.Name):
                self.current_scope_stack[-1].add(node.target.id)
            elif isinstance(node.target, (ast.Tuple, ast.List)):
                for elt in node.target.elts:
                    if isinstance(elt, ast.Name):
                        self.current_scope_stack[-1].add(elt.id)
            self.generic_visit(node)
            
        def visit_AsyncFor(self, node):
            self.visit_For(node)
            
        def visit_ExceptHandler(self, node):
            if node.name:
                self.current_scope_stack[-1].add(node.name)
            self.generic_visit(node)
            
        def visit_Name(self, node):
            if isinstance(node.ctx, ast.Load):
                name = node.id
                if not any(name in scope for scope in self.current_scope_stack):
                    self.errors.append((node.lineno, name))
                    
    visitor = ScopeVisitor(global_names)
    visitor.visit(tree)
    return visitor.errors

py_files = glob.glob("**/*.py", recursive=True)
py_files = [f for f in py_files if "venv" not in f and ".agents" not in f and not f.startswith("scratch")]

print("=== SCOPE & UNDEFINED VARIABLE AUDIT ===")
total_errs = 0
for fpath in py_files:
    errs = check_file_scope(fpath)
    if errs:
        # filter out known dynamic discord extensions / type hints
        filtered = [e for e in errs if e[1] not in ('typing', 'Optional', 'Union', 'List', 'Dict', 'Any', 'Literal', 'Tuple', 'Set', 'Callable', 'TYPE_CHECKING', 'bot', 'self', 'ctx')]
        if filtered:
            print(f"\n{fpath}: {len(filtered)} potential undefined names")
            for lineno, name in filtered[:10]:
                print(f"  Line {lineno}: '{name}' is not in local/global scope")
            total_errs += len(filtered)

print(f"\nTotal potential undefined names across workspace: {total_errs}")
