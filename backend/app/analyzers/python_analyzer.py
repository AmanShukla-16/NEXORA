
import ast


def analyze_python(code: str):
    issues = []

    def add_issue(line, severity, category, title, explanation, suggestion):
        issues.append({
            "line": line,
            "severity": severity,
            "category": category,
            "title": title,
            "explanation": explanation,
            "suggestion": suggestion
        })

    try:
        tree = ast.parse(code)
    except SyntaxError as error:
        add_issue(
            error.lineno or 1,
            "critical",
            "Syntax",
            "Syntax error",
            error.msg,
            "Correct the syntax near this line before running the code."
        )
        return {
            "language": "python",
            "score": 0,
            "issues": issues,
            "summary": {
                "critical": 1,
                "high": 0,
                "medium": 0,
                "low": 0
            }
        }

    for node in ast.walk(tree):

        if isinstance(node, ast.Call):

            if isinstance(node.func, ast.Name):
                if node.func.id in ("eval", "exec"):
                    add_issue(
                        node.lineno,
                        "high",
                        "Security",
                        f"Use of {node.func.id}()",
                        "Dynamic code execution can run untrusted input as Python code.",
                        "Avoid dynamic execution. Use safer alternatives such as explicit parsing."
                    )

            if isinstance(node.func, ast.Attribute):
                if node.func.attr in ("system", "Popen", "run", "call"):
                    for keyword in node.keywords:
                        if keyword.arg == "shell" and isinstance(keyword.value, ast.Constant) and keyword.value.value is True:
                            add_issue(
                                node.lineno,
                                "high",
                                "Security",
                                "Shell execution enabled",
                                "Using shell=True with untrusted input can introduce command injection risks.",
                                "Avoid shell=True and pass command arguments as a list."
                            )

                if node.func.attr == "loads":
                    if isinstance(node.func.value, ast.Name) and node.func.value.id == "pickle":
                        add_issue(
                            node.lineno,
                            "high",
                            "Security",
                            "Unsafe pickle deserialization",
                            "Loading untrusted pickle data can execute malicious code.",
                            "Only load trusted pickle files. Prefer safer data formats for untrusted input."
                        )

        if isinstance(node, (ast.Assign, ast.AnnAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]

            for target in targets:
                if isinstance(target, ast.Name):
                    name = target.id.lower()
                    sensitive = ("password", "secret", "api_key", "apikey", "token")

                    if any(word in name for word in sensitive):
                        value = node.value

                        if isinstance(value, ast.Constant) and isinstance(value.value, str) and value.value:
                            add_issue(
                                node.lineno,
                                "high",
                                "Security",
                                "Possible hardcoded credential",
                                f"The variable '{target.id}' contains a string value directly in source code.",
                                "Load credentials from environment variables or a secure secrets manager."
                            )

        if isinstance(node, ast.ExceptHandler) and node.type is None:
            add_issue(
                node.lineno,
                "medium",
                "Reliability",
                "Bare except clause",
                "Catching every exception can hide unexpected errors and make debugging difficult.",
                "Catch specific exception types instead."
            )

        if isinstance(node, ast.Pass):
            add_issue(
                node.lineno,
                "low",
                "Code quality",
                "Empty pass statement",
                "This statement does nothing and may indicate unfinished code.",
                "Implement the intended behavior or remove the placeholder."
            )

    unique = {}

    for issue in issues:
        key = (issue["line"], issue["title"])
        unique[key] = issue

    issues = sorted(unique.values(), key=lambda item: item["line"])

    weights = {
        "critical": 25,
        "high": 15,
        "medium": 8,
        "low": 3
    }

    score = max(
        0,
        100 - sum(weights[item["severity"]] for item in issues)
    )

    summary = {
        severity: sum(
            1 for issue in issues
            if issue["severity"] == severity
        )
        for severity in ("critical", "high", "medium", "low")
    }

    return {
        "language": "python",
        "score": score,
        "issues": issues,
        "summary": summary
    }
