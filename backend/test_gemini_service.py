
from app.services.gemini_service import analyze_with_gemini

sample_code = """
def add_numbers(a, b):
    result = a - b
    return result

print(add_numbers(10, 5))
"""

static_analysis = {
    "language": "python",
    "score": 100,
    "issues": [],
    "summary": {
        "critical": 0,
        "high": 0,
        "medium": 0,
        "low": 0
    }
}

result = analyze_with_gemini(sample_code, static_analysis)

print("\n========== NEXORA AI REVIEW ==========\n")

print("SUMMARY:")
print(result["summary"])

print("\nDETECTED ISSUES:")
for issue in result["detected_issues"]:
    print(issue)

print("\nCORRECTED CODE:")
print(result["corrected_code"])

print("\nCHANGES:")
for change in result["changes"]:
    print(change)

print("\nEXPECTED OUTPUT:")
print(result["expected_output"])
