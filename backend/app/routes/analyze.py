
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.analyzers.python_analyzer import analyze_python
from app.services.gemini_service import analyze_with_gemini

router = APIRouter(prefix="/api", tags=["Code Intelligence"])


class AnalysisRequest(BaseModel):
    code: str = Field(min_length=1, max_length=100000)
    language: str = "python"
    previous_code: str | None = Field(
        default=None,
        max_length=100000
    )


@router.post("/analyze")
def analyze_code(request: AnalysisRequest):

    # Validate language
    if request.language.lower() != "python":
        raise HTTPException(
            status_code=400,
            detail="Currently supported language: Python"
        )

    # Run static analysis
    try:
        static_result = analyze_python(request.code)
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Static analysis failed: {str(error)}"
        )

    # Skip AI review if syntax errors exist
    if static_result["summary"]["critical"] > 0:
        return {
            **static_result,
            "ai_status": "skipped",
            "ai_message": (
                "AI review skipped because syntax errors were detected."
            ),
            "ai_error": None,
            "ai_review": None
        }

    # Run Gemini AI review
    try:
        ai_result = analyze_with_gemini(
            request.code,
            static_result,
            request.previous_code
        )

        return {
            **static_result,
            "ai_status": "success",
            "ai_message": "AI review completed successfully.",
            "ai_error": None,
            "ai_review": ai_result
        }

    except Exception as error:
        print(f"\nNEXORA AI REVIEW ERROR: {repr(error)}\n")

        return {
            **static_result,
            "ai_status": "unavailable",
            "ai_message": "AI review is temporarily unavailable.",
            "ai_error": str(error),
            "ai_review": None
        }
