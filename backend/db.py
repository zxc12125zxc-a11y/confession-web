"""SQLite database initialization and parameterized CRUD helpers."""

from __future__ import annotations

from pathlib import Path
import sqlite3
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = PROJECT_ROOT / "schema.sql"
DEFAULT_DB_PATH = PROJECT_ROOT / "data" / "confession.db"

DEFAULT_CARD = {
    "id": "default",
    "recipient_name": "คนพิเศษของเรา",
    "sender_name": "คนที่ยิ้มได้ทุกครั้งที่คุยกับเธอ",
    "headline": "ขอฝากหัวใจดวงเล็กๆ ไว้กับเธอได้ไหม",
    "main_message": (
        "ตั้งแต่ได้รู้จักเธอ วันธรรมดาๆ ก็เหมือนถูกแต้มด้วยสีพาสเทลสดใสขึ้นมาเลยนะ "
        "เราชอบเสียงหัวเราะ ความใจดี และทุกโมเมนต์เล็กๆ ที่เธอเป็นตัวเองมากๆ "
        "วันนี้เลยให้เจ้ากระต่ายตัวน้อยถือจดหมายมาบอกตรงๆ ว่า… เราชอบเธอนะ\n\n"
        "ไม่ต้องรีบตอบก็ได้นะ แค่อยากให้เธอรู้ว่ามีคนหนึ่งแอบเชียร์ "
        "และดีใจเสมอที่ได้เป็นส่วนเล็กๆ ในรอยยิ้มของเธอ"
    ),
    "theme_key": "pastel-pink-sky",
}


def resolve_db_path(database_url: str | None = None) -> Path:
    """Resolve sqlite path from DATABASE_URL or fallback default."""
    if not database_url:
        return DEFAULT_DB_PATH
    cleaned = database_url.strip()
    if cleaned.startswith("sqlite:///"):
        return Path(cleaned.removeprefix("sqlite:///")).resolve()
    if cleaned.startswith("sqlite://"):
        return Path(cleaned.removeprefix("sqlite://")).resolve()
    return Path(cleaned).resolve()


def get_connection(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: Path) -> None:
    """Create schema tables and seed the default confession card idempotently."""
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    with get_connection(db_path) as conn:
        conn.executescript(schema_sql)
        conn.execute(
            """
            INSERT OR IGNORE INTO confession_cards
                (id, recipient_name, sender_name, headline, main_message, theme_key)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                DEFAULT_CARD["id"],
                DEFAULT_CARD["recipient_name"],
                DEFAULT_CARD["sender_name"],
                DEFAULT_CARD["headline"],
                DEFAULT_CARD["main_message"],
                DEFAULT_CARD["theme_key"],
            ),
        )
        conn.commit()


def get_card(db_path: Path, card_id: str = "default") -> dict[str, Any] | None:
    """Return card data plus aggregate response counts using parameterized SQL."""
    with get_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT id, recipient_name, sender_name, headline, main_message, theme_key, created_at
            FROM confession_cards
            WHERE id = ?
            """,
            (card_id,),
        ).fetchone()
        if row is None:
            return None
        counts = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN answer = 'yes' THEN 1 ELSE 0 END) AS yes_count,
                SUM(CASE WHEN answer = 'maybe' THEN 1 ELSE 0 END) AS maybe_count
            FROM confession_responses
            WHERE card_id = ?
            """,
            (card_id,),
        ).fetchone()
        data = dict(row)
        data["response_summary"] = {
            "total": int(counts["total"] or 0),
            "yes": int(counts["yes_count"] or 0),
            "maybe": int(counts["maybe_count"] or 0),
        }
        return data


def create_response(
    db_path: Path,
    *,
    card_id: str,
    answer: str,
    reply_note: str = "",
) -> dict[str, Any]:
    """Validate and store a confession response using parameterized SQL."""
    clean_card = card_id.strip() if isinstance(card_id, str) else ""
    clean_answer = answer.strip().lower() if isinstance(answer, str) else ""
    clean_note = reply_note.strip() if isinstance(reply_note, str) else ""

    if not clean_card:
        raise ValueError("card_id is required")
    if clean_answer not in {"yes", "maybe"}:
        raise ValueError("answer must be 'yes' or 'maybe'")
    if len(clean_note) > 280:
        raise ValueError("reply_note must be 280 characters or fewer")

    with get_connection(db_path) as conn:
        exists = conn.execute(
            "SELECT 1 FROM confession_cards WHERE id = ?",
            (clean_card,),
        ).fetchone()
        if exists is None:
            raise LookupError(f"card '{clean_card}' not found")

        cursor = conn.execute(
            """
            INSERT INTO confession_responses (card_id, answer, reply_note)
            VALUES (?, ?, ?)
            """,
            (clean_card, clean_answer, clean_note),
        )
        new_id = cursor.lastrowid
        row = conn.execute(
            """
            SELECT id, card_id, answer, reply_note, responded_at
            FROM confession_responses
            WHERE id = ?
            """,
            (new_id,),
        ).fetchone()
        conn.commit()
        return dict(row)


def list_responses(db_path: Path, card_id: str = "default", limit: int = 20) -> list[dict[str, Any]]:
    """List recent responses safely bounded by limit."""
    safe_limit = max(1, min(int(limit), 100))
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT id, card_id, answer, reply_note, responded_at
            FROM confession_responses
            WHERE card_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (card_id, safe_limit),
        ).fetchall()
        return [dict(r) for r in rows]
