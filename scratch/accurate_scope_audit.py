import ast
import glob
import builtins

def check_file_real_errors(fpath):
    with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    
    try:
        tree = ast.parse(content, filename=fpath)
    except Exception as e:
        return [f"SyntaxError: {e}"]
        
    builtin_names = set(dir(builtins))
    builtin_names.update([
        "discord", "commands", "app_commands", "tasks", "self", "cls", "ctx", "bot",
        "Optional", "Union", "List", "Dict", "Any", "Literal", "Tuple", "Set", "Callable", "TYPE_CHECKING",
        "__file__", "__name__", "__doc__", "__all__"
    ])
    
    global_names = set(builtin_names)
    
    for node in tree.body:
        if isinstance(node, ast.Import):
            for n in node.names:
                global_names.add(n.asname or n.name.split('.')[0])
        elif isinstance(node, ast.ImportFrom):
            for n in node.names:
                global_names.add(n.asname or n.name)
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            global_names.add(node.name)
        elif isinstance(node, ast.Assign):
            for t in node.targets:
                if isinstance(t, ast.Name):
                    global_names.add(t.id)
                elif isinstance(t, (ast.Tuple, ast.List)):
                    for elt in t.elts:
                        if isinstance(elt, ast.Name):
                            global_names.add(elt.id)

    class ScopeVisitor(ast.NodeVisitor):
        def __init__(self, globals_set):
            self.current_scope_stack = [set(globals_set)]
            self.errors = []
            
        def _add_target(self, target):
            if isinstance(target, ast.Name):
                self.current_scope_stack[-1].add(target.id)
            elif isinstance(target, (ast.Tuple, ast.List)):
                for elt in target.elts:
                    self._add_target(elt)
            elif isinstance(target, ast.Starred):
                self._add_target(target.value)

        def visit_FunctionDef(self, node):
            local_scope = set(self.current_scope_stack[-1])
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
            class_scope = set(self.current_scope_stack[-1])
            self.current_scope_stack.append(class_scope)
            self.generic_visit(node)
            self.current_scope_stack.pop()
            
        def visit_Assign(self, node):
            self.generic_visit(node)
            for t in node.targets:
                self._add_target(t)
                
        def visit_AugAssign(self, node):
            self.generic_visit(node)
            self._add_target(node.target)

        def visit_AnnAssign(self, node):
            self.generic_visit(node)
            self._add_target(node.target)

        def visit_For(self, node):
            self._add_target(node.target)
            self.generic_visit(node)
            
        def visit_AsyncFor(self, node):
            self.visit_For(node)
            
        def visit_With(self, node):
            for item in node.items:
                if item.optional_vars:
                    self._add_target(item.optional_vars)
            self.generic_visit(node)
            
        def visit_AsyncWith(self, node):
            self.visit_With(node)
            
        def visit_ExceptHandler(self, node):
            if node.name:
                self.current_scope_stack[-1].add(node.name)
            self.generic_visit(node)
            
        def visit_ListComp(self, node):
            local_scope = set(self.current_scope_stack[-1])
            for gen in node.generators:
                self._add_target_to_scope(gen.target, local_scope)
            self.current_scope_stack.append(local_scope)
            self.generic_visit(node)
            self.current_scope_stack.pop()
            
        def visit_SetComp(self, node):
            self.visit_ListComp(node)
            
        def visit_DictComp(self, node):
            self.visit_ListComp(node)
            
        def visit_GeneratorExp(self, node):
            self.visit_ListComp(node)

        def _add_target_to_scope(self, target, scope):
            if isinstance(target, ast.Name):
                scope.add(target.id)
            elif isinstance(target, (ast.Tuple, ast.List)):
                for elt in target.elts:
                    self._add_target_to_scope(elt, scope)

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

real_findings = {}
for fpath in py_files:
    errs = check_file_real_errors(fpath)
    if errs:
        real_findings[fpath] = errs

print(f"Files with real undefined name candidates: {len(real_findings)}")
for fpath, errs in real_findings.items():
    print(f"\n{fpath} ({len(errs)} items):")
    for lineno, name in errs:
        print(f"  Line {lineno}: '{name}'")
