"""Automated API, validation, XSS/SQLi, and static security tests for confession-web."""

from __future__ import annotations

from http.client import HTTPConnection
import json
from pathlib import Path
import tempfile
import threading
import unittest

from backend.app import create_server


class TestConfessionWebAPI(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test.db"
        self.server = create_server(host="127.0.0.1", port=0, db_path=self.db_path)
        self.port = self.server.server_address[1]
        self._thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self._thread.start()

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self._tmp.cleanup()

    def _request(self, method: str, path: str, body: dict | None = None) -> tuple[int, dict, str]:
        conn = HTTPConnection("127.0.0.1", self.port, timeout=5)
        headers = {}
        payload = None
        if body is not None:
            payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"
            headers["Content-Length"] = str(len(payload))
        conn.request(method, path, body=payload, headers=headers)
        resp = conn.getresponse()
        raw_bytes = resp.read()
        text = raw_bytes.decode("utf-8", errors="replace")
        resp_headers = {k.lower(): v for k, v in resp.getheaders()}
        conn.close()
        return resp.status, resp_headers, text

    def test_healthcheck_and_security_headers(self) -> None:
        status, headers, body = self._request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), {"status": "ok"})
        self.assertEqual(headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(headers.get("x-frame-options"), "DENY")
        self.assertIn("content-security-policy", headers)

    def test_static_frontend_and_path_traversal_block(self) -> None:
        status, _, html = self._request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn("จดหมายน้อยๆ", html)

        img_status, img_headers, _ = self._request("GET", "/assets/bunny_letter.jpg")
        self.assertEqual(img_status, 200)
        self.assertIn("image/jpeg", img_headers.get("content-type", ""))

        bad_status, _, _ = self._request("GET", "/../schema.sql")
        self.assertIn(bad_status, {403, 404})

    def test_card_and_response_crud_flow(self) -> None:
        st, _, raw = self._request("GET", "/api/card")
        self.assertEqual(st, 200)
        card = json.loads(raw)
        self.assertEqual(card["recipient_name"], "คนพิเศษของเรา")
        self.assertEqual(card["response_summary"]["total"], 0)

        st2, _, created_raw = self._request(
            "POST",
            "/api/responses",
            {"card_id": "default", "answer": "yes", "reply_note": "ชอบเหมือนกันนะ"},
        )
        self.assertEqual(st2, 201)
        created = json.loads(created_raw)
        self.assertEqual(created["answer"], "yes")

        st3, _, list_raw = self._request("GET", "/api/responses?card_id=default")
        self.assertEqual(st3, 200)
        items = json.loads(list_raw)["items"]
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["reply_note"], "ชอบเหมือนกันนะ")

    def test_validation_and_sqli_safety(self) -> None:
        # Invalid answer enum
        st, _, _ = self._request("POST", "/api/responses", {"card_id": "default", "answer": "invalid"})
        self.assertEqual(st, 400)

        # Too long note (>280 chars)
        st2, _, _ = self._request(
            "POST",
            "/api/responses",
            {"card_id": "default", "answer": "maybe", "reply_note": "a" * 281},
        )
        self.assertEqual(st2, 400)

        # SQL injection attempt stored literally without harming DB
        sqli = "'); DROP TABLE confession_responses; --"
        st3, _, _ = self._request(
            "POST",
            "/api/responses",
            {"card_id": "default", "answer": "maybe", "reply_note": sqli},
        )
        self.assertEqual(st3, 201)
        st4, _, list_raw = self._request("GET", "/api/responses?card_id=default")
        self.assertEqual(st4, 200)
        self.assertEqual(json.loads(list_raw)["items"][0]["reply_note"], sqli)

        # XSS payload round-trips literally (escaped on frontend via textContent)
        xss = "<script>alert(1)</script>"
        st5, _, _ = self._request(
            "POST",
            "/api/responses",
            {"card_id": "default", "answer": "yes", "reply_note": xss},
        )
        self.assertEqual(st5, 201)


if __name__ == "__main__":
    unittest.main()
