"""Test harness for learn-python.

The same file runs in two places:
- in the browser, inside Pyodide in a Web Worker (functions `run` and `check`);
- under CPython for `npm run check` (`python3 harness.py --check-all < exercises.json`).

Learner code is compiled as "<main>" so tracebacks can be cut down to the learner's own lines.
"""

import ast
import builtins
import io
import json
import linecache
import math
import sys
import traceback

FILENAME = "<main>"
MAX_OUTPUT = 100_000


class OutputLimit(Exception):
    pass


class Timeout(BaseException):
    pass


class CappedOutput(io.StringIO):
    def write(self, s):
        if self.tell() + len(s) > MAX_OUTPUT:
            raise OutputLimit()
        return super().write(s)


# ---------------------------------------------------------------- errors

FRIENDLY = {
    "EOFError": "Your program called input() more often than there are input lines.",
    "OutputLimit": "Your program printed more than 100 000 characters. Is there an endless loop?",
    "IndentationError": "Check the spaces at the start of the line: blocks after a ':' must be indented, and one block must use the same indent.",
    "TabError": "Tabs and spaces are mixed in one block. Use 4 spaces.",
}


def _error(e, code):
    linecache.cache[FILENAME] = (len(code), None, code.splitlines(True), FILENAME)
    name = type(e).__name__
    if isinstance(e, OutputLimit):
        return {"type": "OutputLimit", "message": FRIENDLY["OutputLimit"], "traceback": FRIENDLY["OutputLimit"]}
    if isinstance(e, SyntaxError):
        line = e.lineno or 0
        src = (e.text or "").rstrip("\n")
        caret = ""
        if e.offset and src:
            caret = "\n    " + " " * (max(e.offset, 1) - 1 - (len(src) - len(src.lstrip()))) + "^"
        tb = f"  line {line}\n    {src.strip()}{caret}\n{name}: {e.msg}"
        return {"type": name, "message": e.msg, "traceback": tb, "line": line}
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == FILENAME]
    parts = []
    for f in frames:
        where = "" if f.name == "<module>" else f", in {f.name}"
        parts.append(f"  line {f.lineno}{where}\n    {(f.line or '').strip()}")
    message = str(e)
    tb = "\n".join(parts + [f"{name}: {message}" if message else name])
    out = {"type": name, "message": message, "traceback": tb}
    if frames:
        out["line"] = frames[-1].lineno
    return out


# ---------------------------------------------------------------- running

def _exec(code, stdin="", ns=None):
    """Run `code` as a program. Returns (stdout, error_or_None, namespace)."""
    if ns is None:
        ns = {"__name__": "__main__", "__builtins__": builtins}
    out = CappedOutput()
    old_in, old_out = sys.stdin, sys.stdout
    sys.stdin, sys.stdout = io.StringIO(stdin), out
    err = None
    try:
        exec(compile(code, FILENAME, "exec"), ns)
    except Timeout:
        raise
    except SystemExit as e:
        if e.code not in (None, 0):
            err = {"type": "SystemExit", "message": str(e.code), "traceback": f"SystemExit: {e.code}"}
    except BaseException as e:  # noqa: BLE001 - learner code can raise anything
        err = _error(e, code)
    finally:
        sys.stdin, sys.stdout = old_in, old_out
    return out.getvalue(), err, ns


def run(code, stdin=""):
    stdout, err, _ = _exec(code, stdin)
    res = {"stdout": stdout}
    if err:
        res["error"] = err
    return json.dumps(res)


# ---------------------------------------------------------------- comparing

def _norm_end(s):
    return s.replace("\r\n", "\n").rstrip()


def _norm_typed(s):
    lines = [ln.rstrip() for ln in s.replace("\r\n", "\n").split("\n")]
    return "\n".join(lines).strip("\n")


def _first_diff(expected, got):
    """Plain-words description of the first difference between two outputs."""
    e_lines, g_lines = expected.split("\n"), got.split("\n")
    for i in range(max(len(e_lines), len(g_lines))):
        e = e_lines[i] if i < len(e_lines) else None
        g = g_lines[i] if i < len(g_lines) else None
        if e == g:
            continue
        n = i + 1
        if e is None:
            return f"Line {n} is extra: you printed {g!r}, but the output should end after line {n - 1}."
        if g is None:
            return f"Line {n} is missing: expected {e!r}."
        col = next((k for k in range(min(len(e), len(g))) if e[k] != g[k]), min(len(e), len(g)))
        return f"Line {n}, column {col + 1}: expected {e!r}, you printed {g!r}."
    return "The outputs differ only in whitespace at the end of a line."


def _type_name(v):
    return type(v).__name__


def _same(a, b):
    if type(a) is not type(b):
        return False
    if isinstance(a, float):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9) or (math.isnan(a) and math.isnan(b))
    if isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
    return a == b


# ---------------------------------------------------------------- uses (AST)

def _constructs(code):
    tree = ast.parse(code)
    found = set()
    for node in ast.walk(tree):
        t = type(node)
        if t is ast.If:
            found.add("if")
            if node.orelse:
                found.add("else")
        elif t is ast.Match:
            found.add("match")
        elif t is ast.MatchOr:
            found.add("or-pattern")
        elif t is ast.While:
            found.add("while")
            if node.orelse:
                found.add("while-else")
        elif t is ast.For:
            found.add("for")
            if node.orelse:
                found.add("for-else")
        elif t is ast.Break:
            found.add("break")
        elif t is ast.Continue:
            found.add("continue")
        elif t is ast.Pass:
            found.add("pass")
        elif t is ast.Assert:
            found.add("assert")
        elif t is ast.FunctionDef:
            found.add("def")
        elif t is ast.JoinedStr:
            found.add("f-string")
        elif t is ast.ListComp:
            found.add("list-comprehension")
        elif t is ast.Slice:
            found.add("slice")
            if node.step is not None:
                found.add("with-step-slice")
        elif t is ast.AugAssign:
            found.add("augmented-assign")
        elif t is ast.IfExp:
            found.add("conditional-expr")
        elif t is ast.NamedExpr:
            found.add("walrus")
        elif t is ast.Compare and len(node.ops) > 1:
            found.add("chained-comparison")
        elif t is ast.Assign and any(isinstance(tg, (ast.Tuple, ast.List)) for tg in node.targets):
            found.add("tuple-unpack")
        elif t is ast.Import and any(a.name == "math" for a in node.names):
            found.add("import math")
        elif t is ast.ImportFrom and node.module == "math":
            found.add("import math")
        elif t is ast.Call:
            if isinstance(node.func, ast.Name):
                found.add("call:" + node.func.id)
                if node.func.id in ("input", "print"):
                    found.add(node.func.id)
            elif isinstance(node.func, ast.Attribute):
                found.add("method:" + node.func.attr)
    # `elif` is not a node of its own: look for the keyword in the tokens.
    import tokenize
    try:
        for tok in tokenize.generate_tokens(io.StringIO(code).readline):
            if tok.type == tokenize.NAME and tok.string == "elif":
                found.add("elif")
    except (tokenize.TokenError, IndentationError, SyntaxError):
        pass
    return found


def _describe(c):
    if c.startswith("call:"):
        return f"a call of {c[5:]}()"
    if c.startswith("method:"):
        return f"the method .{c[7:]}()"
    return {
        "f-string": "an f-string",
        "list-comprehension": "a list comprehension",
        "slice": "slicing ([a:b])",
        "with-step-slice": "a slice with a step ([a:b:k])",
        "augmented-assign": "an augmented assignment (+=, -=, …)",
        "conditional-expr": "a conditional expression (x if c else y)",
        "walrus": "the walrus operator :=",
        "tuple-unpack": "tuple unpacking (a, b = …)",
        "import math": "import math",
        "or-pattern": "an or-pattern in a case (case 1 | 2)",
        "chained-comparison": "a chained comparison (a < b < c)",
        "while-else": "a while … else",
        "for-else": "a for … else",
    }.get(c, f"the {c} statement")


# ---------------------------------------------------------------- tests

def _run_test(test, code):
    kind = test["kind"]
    res = {"kind": kind, "msg": test.get("msg", ""), "ok": False}

    if kind == "uses":
        try:
            found = _constructs(code)
        except SyntaxError as e:
            res["error"] = _error(e, code)
            res["detail"] = "The code has a syntax error, so its structure can't be checked."
            return res
        missing = [c for c in test.get("require", []) if c not in found]
        banned = [c for c in test.get("forbid", []) if c in found]
        if missing:
            res["detail"] = "Your code must use " + ", ".join(_describe(c) for c in missing) + "."
        elif banned:
            res["detail"] = "Your code must not use " + ", ".join(_describe(c) for c in banned) + "."
        else:
            res["ok"] = True
        return res

    stdin = test.get("stdin", "")
    if stdin:
        res["stdin"] = stdin
    stdout, err, ns = _exec(code, stdin)

    if kind == "io":
        expected = test["stdout"]
        res["expected"] = expected
        res["got"] = stdout
        if err:
            res["error"] = err
            res["detail"] = FRIENDLY.get(err["type"], "Your program stopped with an error.")
            return res
        if _norm_end(stdout) == _norm_end(expected):
            res["ok"] = True
        elif _norm_end(stdout) == "":
            res["detail"] = f"Your program printed nothing. The first expected line is {_norm_end(expected).split(chr(10))[0]!r}."
        else:
            res["detail"] = _first_diff(_norm_end(expected), _norm_end(stdout))
        return res

    if err:
        res["error"] = err
        res["got"] = stdout
        res["detail"] = FRIENDLY.get(err["type"], "Your program stopped with an error before the check could run.")
        return res

    if kind == "call":
        expr = test["expr"]
        expect = eval(test["expect"], {})
        res["expected"] = test["expect"]
        try:
            got = eval(compile(expr, "<check>", "eval"), ns)
        except NameError:
            res["detail"] = f"{expr.split('(')[0].split('[')[0]} is not defined after your program ran."
            return res
        except Exception as e:  # noqa: BLE001
            res["error"] = _error(e, code)
            res["detail"] = f"Evaluating {expr} raised {type(e).__name__}."
            return res
        res["got"] = repr(got)
        if _same(got, expect):
            res["ok"] = True
        elif type(got) is not type(expect) and not isinstance(got, (list, tuple)):
            res["detail"] = f"{expr} should be the {_type_name(expect)} {expect!r}, but it is the {_type_name(got)} {got!r}."
        else:
            res["detail"] = f"{expr} should be {expect!r}, but it is {got!r}."
        return res

    if kind == "assert":
        out = CappedOutput()
        old = sys.stdout
        sys.stdout = out
        try:
            exec(compile(test["code"], "<check>", "exec"), ns)
            res["ok"] = True
        except AssertionError as e:
            res["detail"] = str(e) or test.get("msg") or "A check about your program's result failed."
        except Timeout:
            raise
        except BaseException as e:  # noqa: BLE001
            res["detail"] = f"The check raised {type(e).__name__}: {e}"
        finally:
            sys.stdout = old
        return res

    res["detail"] = f"Unknown test kind {kind!r}"
    return res


def _check(exercise, submission):
    if exercise["kind"] == "predict-output":
        stdout, err, _ = _exec(exercise["solution"], exercise.get("stdin", ""))
        expected = stdout if not err else stdout + err["traceback"].split("\n")[-1] + "\n"
        ok = _norm_typed(submission) == _norm_typed(expected) and _norm_typed(submission) != ""
        res = {"kind": "predict", "msg": "Your answer matches the real output", "ok": ok, "got": submission}
        if not ok:
            res["detail"] = (
                "Type the output first." if not submission.strip()
                else _first_diff(_norm_typed(expected), _norm_typed(submission))
            )
        return [res]
    return [_run_test(t, submission) for t in exercise["tests"]]


def check(exercise_json, submission):
    results = _check(json.loads(exercise_json), submission)
    return json.dumps({"passed": all(r["ok"] for r in results), "results": results})


def expected_output(exercise_json):
    """predict-output: the real output, shown after the answer is solved or revealed."""
    ex = json.loads(exercise_json)
    stdout, err, _ = _exec(ex["solution"], ex.get("stdin", ""))
    return stdout if not err else stdout + err["traceback"].split("\n")[-1] + "\n"


# ---------------------------------------------------------------- CPython build check

def _check_all():
    import signal

    def on_alarm(*_):
        raise Timeout()

    signal.signal(signal.SIGALRM, on_alarm)
    exercises = json.load(sys.stdin)
    report = []
    for ex in exercises:
        row = {"id": ex["id"]}
        for which in ("solution", "starter"):
            submission = ex[which]
            if ex["kind"] == "predict-output" and which == "solution":
                submission = expected_output(json.dumps(ex))
            signal.setitimer(signal.ITIMER_REAL, 3)
            try:
                results = _check(ex, submission)
                row[which] = {
                    "passed": all(r["ok"] for r in results),
                    "failed": [
                        {"msg": r["msg"], "detail": r.get("detail"), "error": (r.get("error") or {}).get("traceback")}
                        for r in results if not r["ok"]
                    ],
                }
            except Timeout:
                row[which] = {"passed": False, "timedOut": True, "failed": [{"msg": "timed out"}]}
            finally:
                signal.setitimer(signal.ITIMER_REAL, 0)
        report.append(row)
    sys.__stdout__.write(json.dumps(report))


if __name__ == "__main__" and "--check-all" in sys.argv:
    _check_all()
