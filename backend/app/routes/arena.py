
import hashlib
import hmac
import secrets
import sqlite3

from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)
from pydantic import BaseModel, Field, EmailStr

from app.database import get_connection
from app.arena_evaluator import evaluate_two_sum


router = APIRouter(prefix="/api/arena", tags=["NEXORA Arena"])

security = HTTPBearer(auto_error=False)


# -------------------------
# Password utilities
# -------------------------

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt,
        200000
    )

    return salt.hex() + ":" + password_hash.hex()


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, hash_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)

        calculated = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode(),
            salt,
            200000
        )

        return hmac.compare_digest(
            calculated.hex(),
            hash_hex
        )

    except (ValueError, TypeError):
        return False


# -------------------------
# Authentication
# -------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Please log in first."
        )

    token = credentials.credentials

    with get_connection() as conn:
        user = conn.execute("""
            SELECT
                users.id,
                users.username,
                users.email,
                users.points,
                users.role
            FROM sessions
            JOIN users ON sessions.user_id = users.id
            WHERE sessions.token = ?
        """, (token,)).fetchone()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session."
        )

    return dict(user)


def require_admin(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access required."
        )

    return current_user


# -------------------------
# Request models
# -------------------------

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class SubmissionRequest(BaseModel):
    challenge_id: int
    language: str = Field(default="python", max_length=30)
    code: str = Field(min_length=1, max_length=100000)
    explanation: str = Field(min_length=10, max_length=5000)


class RoleUpdateRequest(BaseModel):
    role: str


# -------------------------
# Registration
# -------------------------

@router.post("/register")
def register_user(request: RegisterRequest):

    username = request.username.strip()
    email = str(request.email).lower()

    if not username:
        raise HTTPException(
            400,
            "Username cannot be empty."
        )

    password_hash = hash_password(request.password)

    try:
        with get_connection() as conn:
            cursor = conn.execute("""
                INSERT INTO users
                (username, email, password_hash, role)
                VALUES (?, ?, ?, 'user')
            """, (
                username,
                email,
                password_hash
            ))

            user_id = cursor.lastrowid
            conn.commit()

        return {
            "message": "Account created successfully.",
            "user_id": user_id,
            "username": username,
            "role": "user"
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Username or email already exists."
        )


# -------------------------
# Login
# -------------------------

@router.post("/login")
def login_user(request: LoginRequest):

    email = str(request.email).lower()

    with get_connection() as conn:
        user = conn.execute("""
            SELECT
                id,
                username,
                email,
                password_hash,
                points,
                role
            FROM users
            WHERE email = ?
        """, (email,)).fetchone()

        if not user or not verify_password(
            request.password,
            user["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password."
            )

        token = secrets.token_urlsafe(32)

        conn.execute("""
            INSERT INTO sessions (user_id, token)
            VALUES (?, ?)
        """, (user["id"], token))

        conn.commit()

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "points": user["points"],
            "role": user["role"]
        }
    }


# -------------------------
# Logout
# -------------------------

@router.post("/logout")
def logout_user(
    current_user: dict = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    with get_connection() as conn:
        conn.execute("""
            DELETE FROM sessions
            WHERE token = ?
        """, (credentials.credentials,))

        conn.commit()

    return {
        "message": "Logged out successfully."
    }


# -------------------------
# Current user profile
# -------------------------

@router.get("/me")
def get_profile(
    current_user: dict = Depends(get_current_user)
):

    with get_connection() as conn:
        solved = conn.execute("""
            SELECT COUNT(DISTINCT challenge_id)
            FROM submissions
            WHERE user_id = ?
            AND status = 'ACCEPTED'
        """, (current_user["id"],)).fetchone()[0]

    return {
        **current_user,
        "solved_challenges": solved
    }


# -------------------------
# Challenge catalogue
# -------------------------

@router.get("/challenges")
def get_challenges():

    with get_connection() as conn:
        challenges = conn.execute("""
            SELECT * FROM challenges
            ORDER BY id
        """).fetchall()

    return [dict(item) for item in challenges]


@router.get("/challenges/{challenge_id}")
def get_challenge(challenge_id: int):

    with get_connection() as conn:
        challenge = conn.execute("""
            SELECT * FROM challenges
            WHERE id = ?
        """, (challenge_id,)).fetchone()

    if not challenge:
        raise HTTPException(
            404,
            "Challenge not found."
        )

    return dict(challenge)


# -------------------------
# Submit solution
# -------------------------

@router.post("/submit")
def submit_solution(
    request: SubmissionRequest,
    current_user: dict = Depends(get_current_user)
):

    if request.language.lower() != "python":
        raise HTTPException(
            400,
            "Currently, only Python submissions are supported."
        )

    if request.challenge_id != 1:
        raise HTTPException(
            400,
            "Automated evaluation is currently available for Two Sum only."
        )

    evaluation = evaluate_two_sum(request.code)

    status = evaluation["status"]
    points_awarded = 0

    with get_connection() as conn:

        previous = conn.execute("""
            SELECT id FROM submissions
            WHERE user_id = ?
            AND challenge_id = ?
            AND status = 'ACCEPTED'
        """, (
            current_user["id"],
            request.challenge_id
        )).fetchone()

        if status == "ACCEPTED" and previous:
            status = "ALREADY_SOLVED"

        elif status == "ACCEPTED":
            points_awarded = 10

            conn.execute("""
                UPDATE users
                SET points = points + ?
                WHERE id = ?
            """, (
                points_awarded,
                current_user["id"]
            ))

        cursor = conn.execute("""
            INSERT INTO submissions
            (user_id, challenge_id, language, code,
             explanation, status, points_awarded)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            current_user["id"],
            request.challenge_id,
            request.language,
            request.code,
            request.explanation,
            status,
            points_awarded
        ))

        submission_id = cursor.lastrowid
        conn.commit()

    return {
        "message": evaluation["message"],
        "submission_id": submission_id,
        "status": status,
        "passed_test_cases": evaluation["passed"],
        "total_test_cases": evaluation["total"],
        "points_awarded": points_awarded
    }


# -------------------------
# Player submission history
# -------------------------

@router.get("/submissions")
def get_my_submissions(
    current_user: dict = Depends(get_current_user)
):

    with get_connection() as conn:
        submissions = conn.execute("""
            SELECT
                submissions.id,
                submissions.challenge_id,
                challenges.title AS challenge_title,
                submissions.language,
                submissions.status,
                submissions.points_awarded,
                submissions.submitted_at
            FROM submissions
            JOIN challenges
                ON submissions.challenge_id = challenges.id
            WHERE submissions.user_id = ?
            ORDER BY submissions.submitted_at DESC
        """, (current_user["id"],)).fetchall()

    return [dict(item) for item in submissions]


# -------------------------
# Leaderboard
# -------------------------

@router.get("/leaderboard")
def get_leaderboard():

    with get_connection() as conn:
        players = conn.execute("""
            SELECT
                users.id,
                users.username,
                users.points,
                COUNT(DISTINCT submissions.challenge_id) AS solved
            FROM users
            LEFT JOIN submissions
                ON users.id = submissions.user_id
                AND submissions.status = 'ACCEPTED'
            WHERE users.role = 'user'
            GROUP BY users.id
            ORDER BY users.points DESC, solved DESC
            LIMIT 50
        """).fetchall()

    return [dict(player) for player in players]


# =================================================
# ADMIN DASHBOARD
# =================================================

# -------------------------
# Admin statistics
# -------------------------

@router.get("/admin/stats")
def admin_stats(
    admin: dict = Depends(require_admin)
):

    with get_connection() as conn:

        total_users = conn.execute("""
            SELECT COUNT(*) FROM users
            WHERE role = 'user'
        """).fetchone()[0]

        total_admins = conn.execute("""
            SELECT COUNT(*) FROM users
            WHERE role = 'admin'
        """).fetchone()[0]

        total_submissions = conn.execute("""
            SELECT COUNT(*) FROM submissions
        """).fetchone()[0]

        accepted = conn.execute("""
            SELECT COUNT(*) FROM submissions
            WHERE status = 'ACCEPTED'
        """).fetchone()[0]

        total_challenges = conn.execute("""
            SELECT COUNT(*) FROM challenges
        """).fetchone()[0]

        total_points = conn.execute("""
            SELECT COALESCE(SUM(points), 0)
            FROM users
            WHERE role = 'user'
        """).fetchone()[0]

    return {
        "total_users": total_users,
        "total_admins": total_admins,
        "total_submissions": total_submissions,
        "accepted_submissions": accepted,
        "total_challenges": total_challenges,
        "total_points": total_points
    }


# -------------------------
# Admin: list users
# -------------------------

@router.get("/admin/users")
def admin_users(
    admin: dict = Depends(require_admin)
):

    with get_connection() as conn:
        users = conn.execute("""
            SELECT
                id,
                username,
                email,
                points,
                role,
                created_at
            FROM users
            ORDER BY created_at DESC
        """).fetchall()

    return [dict(user) for user in users]


# -------------------------
# Admin: update user role
# -------------------------

@router.patch("/admin/users/{user_id}/role")
def update_user_role(
    user_id: int,
    request: RoleUpdateRequest,
    admin: dict = Depends(require_admin)
):

    if request.role not in ("user", "admin"):
        raise HTTPException(
            400,
            "Role must be user or admin."
        )

    if user_id == admin["id"] and request.role != "admin":
        raise HTTPException(
            400,
            "You cannot remove your own administrator role."
        )

    with get_connection() as conn:

        target = conn.execute("""
            SELECT id FROM users
            WHERE id = ?
        """, (user_id,)).fetchone()

        if not target:
            raise HTTPException(
                404,
                "User not found."
            )

        conn.execute("""
            UPDATE users
            SET role = ?
            WHERE id = ?
        """, (
            request.role,
            user_id
        ))

        conn.commit()

    return {
        "message": "User role updated successfully.",
        "user_id": user_id,
        "role": request.role
    }


# -------------------------
# Admin: recent submissions
# -------------------------

@router.get("/admin/submissions")
def admin_submissions(
    admin: dict = Depends(require_admin)
):

    with get_connection() as conn:
        submissions = conn.execute("""
            SELECT
                submissions.id,
                users.username,
                challenges.title AS challenge_title,
                submissions.language,
                submissions.status,
                submissions.points_awarded,
                submissions.submitted_at
            FROM submissions
            JOIN users
                ON submissions.user_id = users.id
            JOIN challenges
                ON submissions.challenge_id = challenges.id
            ORDER BY submissions.submitted_at DESC
            LIMIT 100
        """).fetchall()

    return [dict(item) for item in submissions]
