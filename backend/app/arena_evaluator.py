
import json
import subprocess
import sys
import tempfile
from pathlib import Path


TWO_SUM_TESTS = [
    {"nums": [2, 7, 11, 15], "target": 9, "expected": [0, 1]},
    {"nums": [3, 2, 4], "target": 6, "expected": [1, 2]},
    {"nums": [3, 3], "target": 6, "expected": [0, 1]},
    {"nums": [-1, -2, -3, -4], "target": -6, "expected": [1, 3]},
]


def evaluate_two_sum(code: str):
    if "def two_sum(" not in code:
        return {
            "status": "REJECTED",
            "passed": 0,
            "total": len(TWO_SUM_TESTS),
            "message": "Your code must define a function named two_sum(nums, target)."
        }

    wrapper = """
import json as _nexora_json

_tests = [
    ([2, 7, 11, 15], 9, [0, 1]),
    ([3, 2, 4], 6, [1, 2]),
    ([3, 3], 6, [0, 1]),
    ([-1, -2, -3, -4], -6, [1, 3]),
]

_results = []

for _nums, _target, _expected in _tests:
    try:
        _actual = two_sum(_nums, _target)

        if not isinstance(_actual, (list, tuple)):
            _results.append(False)
        else:
            _results.append(
                sorted(_actual) == sorted(_expected)
            )
    except Exception:
        _results.append(False)

print("NEXORA_RESULT:" + _nexora_json.dumps(_results))
"""

    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            script_path = Path(temp_dir) / "solution.py"
            script_path.write_text(code + "\n" + wrapper, encoding="utf-8")

            result = subprocess.run(
                [sys.executable, "-I", "-S", str(script_path)],
                capture_output=True,
                text=True,
                timeout=3,
                cwd=temp_dir
            )

            marker = "NEXORA_RESULT:"
            output_lines = result.stdout.splitlines()

            result_line = next(
                (line for line in reversed(output_lines)
                 if line.startswith(marker)),
                None
            )

            if result.returncode != 0 or result_line is None:
                return {
                    "status": "REJECTED",
                    "passed": 0,
                    "total": len(TWO_SUM_TESTS),
                    "message": "Your solution could not be evaluated."
                }

            results = json.loads(result_line[len(marker):])
            passed = sum(results)

            return {
                "status": "ACCEPTED" if passed == len(TWO_SUM_TESTS) else "REJECTED",
                "passed": passed,
                "total": len(TWO_SUM_TESTS),
                "message": "All test cases passed." if passed == len(TWO_SUM_TESTS)
                else "Some test cases failed."
            }

    except subprocess.TimeoutExpired:
        return {
            "status": "REJECTED",
            "passed": 0,
            "total": len(TWO_SUM_TESTS),
            "message": "Execution time limit exceeded."
        }

    except Exception:
        return {
            "status": "REJECTED",
            "passed": 0,
            "total": len(TWO_SUM_TESTS),
            "message": "Evaluation failed."
        }
