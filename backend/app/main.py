
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routes.analyze import router as analyze_router
from app.routes.arena import router as arena_router

app = FastAPI(
    title="NEXORA API",
    description="AI-powered development and career intelligence platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://nexora12-sage.vercel.app",
        "https://nexora12-git-main-nexora-0b99.vercel.app",
        "https://nexora12-6m2qy91uj-nexora-0b99.vercel.app"
    ],
    allow_origin_regex=r"https://nexora12-[a-z0-9]+-nexora-0b99\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(analyze_router)
app.include_router(arena_router)


@app.on_event("startup")
def startup():
    init_db()


@app.get("/")
def home():
    return {
        "message": "NEXORA API is running",
        "status": "online"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
