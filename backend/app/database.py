
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "nexora.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with get_connection() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                points INTEGER DEFAULT 0,
                role TEXT NOT NULL DEFAULT 'user'
                    CHECK(role IN ('user', 'admin')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token TEXT UNIQUE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS challenges (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                category TEXT NOT NULL,
                points INTEGER NOT NULL,
                description TEXT NOT NULL,
                example_input TEXT,
                expected_output TEXT
            );

            CREATE TABLE IF NOT EXISTS submissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                challenge_id INTEGER NOT NULL,
                language TEXT NOT NULL,
                code TEXT NOT NULL,
                explanation TEXT NOT NULL,
                status TEXT DEFAULT 'PENDING',
                points_awarded INTEGER DEFAULT 0,
                submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id),
                FOREIGN KEY(challenge_id) REFERENCES challenges(id)
            );
        """)

        # Migrate existing databases without deleting user data.
        columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(users)")
        }

        if "role" not in columns:
            conn.execute("""
                ALTER TABLE users
                ADD COLUMN role TEXT NOT NULL DEFAULT 'user'
            """)

        count = conn.execute(
            "SELECT COUNT(*) FROM challenges"
        ).fetchone()[0]

        if count == 0:
            seed_challenges = [
                (
                    1, "Two Sum", "Easy", "Arrays", 10,
                    "Given an array of integers and a target, return the indices of two numbers that add up to the target.",
                    "nums = [2, 7, 11, 15], target = 9",
                    "[0, 1]"
                ),
                (
                    2, "Longest Substring", "Medium", "Strings", 30,
                    "Find the length of the longest substring without repeating characters.",
                    's = "abcabcbb"',
                    "3"
                ),
                (
                    3, "Merge Intervals", "Medium", "Arrays", 30,
                    "Given a collection of intervals, merge all overlapping intervals.",
                    "intervals = [[1,3],[2,6],[8,10],[15,18]]",
                    "[[1,6],[8,10],[15,18]]"
                ),
                (
                    4, "Minimum Path Sum", "Hard",
                    "Dynamic Programming", 60,
                    "Find a path from the top-left to bottom-right of a grid that minimizes the sum of its numbers.",
                    "grid = [[1,3,1],[1,5,1],[4,2,1]]",
                    "7"
                ),
                (
                    5, "Graph Shortest Path", "Expert", "Graphs", 100,
                    "Find shortest paths from a starting node to every other node in a weighted graph with non-negative edge weights.",
                    "A weighted graph and a starting node.",
                    "Shortest distance to every node."
                )
            ]

            conn.executemany("""
                INSERT INTO challenges
                (id, title, difficulty, category, points,
                 description, example_input, expected_output)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, seed_challenges)

        conn.commit()
