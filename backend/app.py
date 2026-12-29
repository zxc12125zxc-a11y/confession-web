"""Lightweight Python REST API + static file server for confession-web."""

from __future__ import annotations

from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from . import db


FRONTEND_DIR = (Path(__file__).resolve().parent.parent / "frontend").resolve()
MAX_BODY_BYTES = 8192

SECURITY_HEADERS: tuple[tuple[str, str], ...] = (
    ("X-Content-Type-Options", "nosniff"),
    ("X-Frame-Options", "DENY"),
    ("Referrer-Policy", "no-referrer"),
    (
        "Content-Security-Policy",
        "default-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "script-src 'self'; "
        "img-src 'self' data:; "
        "connect-src 'self'",
    ),
)


def make_handler(db_path: Path) -> type[BaseHTTPRequestHandler]:
    class ConfessionHandler(BaseHTTPRequestHandler):
        server_version = "ConfessionWeb/2.0"

        def log_message(self, format: str, *args: object) -> None:
            # Keep logs concise and avoid leaking payload bodies.
            return

        def _send_security_headers(self) -> None:
            for key, value in SECURITY_HEADERS:
                self.send_header(key, value)

        def _send_json(self, status: int, payload: dict[str, Any]) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self._send_security_headers()
            self.end_headers()
            self.wfile.write(body)

        def _serve_static(self, req_path: str) -> None:
            rel = "index.html" if req_path in {"", "/"} else req_path.lstrip("/")
            candidate = (FRONTEND_DIR / rel).resolve()
            try:
                candidate.relative_to(FRONTEND_DIR)
            except ValueError:
                self._send_json(HTTPStatus.FORBIDDEN, {"error": "forbidden path"})
                return
            if not candidate.exists() or not candidate.is_file():
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
                return
            content_type, _ = mimetypes.guess_type(str(candidate))
            if content_type is None:
                content_type = "application/octet-stream"
            if content_type.startswith("text/") or content_type == "application/javascript":
                content_type += "; charset=utf-8"
            body = candidate.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self._send_security_headers()
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            path = parsed.path
            query = parse_qs(parsed.query)

            if path == "/health":
                self._send_json(HTTPStatus.OK, {"status": "ok"})
                return

            if path == "/api/card":
                card_id = (query.get("id") or ["default"])[0]
                card = db.get_card(db_path, card_id)
                if card is None:
                    self._send_json(HTTPStatus.NOT_FOUND, {"error": "card not found"})
                    return
                self._send_json(HTTPStatus.OK, card)
                return

            if path == "/api/responses":
                card_id = (query.get("card_id") or ["default"])[0]
                try:
                    limit = int((query.get("limit") or ["20"])[0])
                except ValueError:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"error": "limit must be an integer"})
                    return
                items = db.list_responses(db_path, card_id=card_id, limit=limit)
                self._send_json(HTTPStatus.OK, {"items": items})
                return

            if path.startswith("/api/"):
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "api endpoint not found"})
                return

            self._serve_static(path)

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path != "/api/responses":
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "api endpoint not found"})
                return

            length_raw = self.headers.get("Content-Length")
            if not length_raw:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "missing Content-Length"})
                return
            try:
                length = int(length_raw)
            except ValueError:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid Content-Length"})
                return
            if length <= 0 or length > MAX_BODY_BYTES:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid payload size"})
                return

            try:
                payload = json.loads(self.rfile.read(length).decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid JSON body"})
                return
            if not isinstance(payload, dict):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "JSON object required"})
                return

            try:
                created = db.create_response(
                    db_path,
                    card_id=payload.get("card_id", "default"),
                    answer=payload.get("answer", ""),
                    reply_note=payload.get("reply_note", ""),
                )
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
                return
            except LookupError as exc:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
                return

            self._send_json(HTTPStatus.CREATED, created)

    return ConfessionHandler


def create_server(host: str = "127.0.0.1", port: int = 8000, db_path: Path | None = None) -> ThreadingHTTPServer:
    resolved_db = db_path or db.resolve_db_path(os.getenv("DATABASE_URL"))
    db.init_db(resolved_db)
    return ThreadingHTTPServer((host, port), make_handler(resolved_db))


def main() -> None:
    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "0.0.0.0")
    server = create_server(host=host, port=port)
    print(f"Confession Web listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
