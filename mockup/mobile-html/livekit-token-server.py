#!/usr/bin/env python3
"""
Tiny LiveKit token server for the RideMate prototype.

Reads credentials from mockup/mobile-html/.env (gitignored) or the
LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET environment variables.

    LIVEKIT_URL=wss://your-project.livekit.cloud
    LIVEKIT_API_KEY=APIxxxxxxxx
    LIVEKIT_API_SECRET=xxxxxxxx

Endpoints:
    GET /health                      -> { ok, configured }
    GET /token?room=&identity=&name= -> { token, url }

No third-party dependencies. The API secret never reaches the browser.
"""

import base64
import hashlib
import hmac
import json
import os
import re
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_PATH = os.path.join(BASE_DIR, ".env")
PORT = int(os.environ.get("LIVEKIT_TOKEN_PORT", "8787"))


def load_env():
    values = {}
    if os.path.exists(ENV_PATH):
        with open(ENV_PATH, "r", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                values[key.strip()] = value.strip().strip("'\"")
    for key in ("LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"):
        if os.environ.get(key):
            values[key] = os.environ[key]
    return values


def b64url(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def make_token(api_key, api_secret, room, identity, name, ttl=6 * 60 * 60):
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "exp": now + ttl,
        "nbf": now - 10,
        "iss": api_key,
        "sub": identity,
        "name": name or identity,
        "video": {
            "room": room,
            "roomJoin": True,
            "canPublish": True,
            "canSubscribe": True,
            "canPublishData": True,
        },
    }
    signing_input = b64url(json.dumps(header, separators=(",", ":")).encode()) + "." + \
        b64url(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(api_secret.encode(), signing_input.encode(), hashlib.sha256).digest()
    return signing_input + "." + b64url(signature)


def clean(value, fallback, limit=64):
    value = (value or "").strip()
    value = re.sub(r"[^a-zA-Z0-9._-]", "-", value)[:limit]
    return value or fallback


class Handler(BaseHTTPRequestHandler):
    server_version = "RideMateLiveKit/1.0"

    def _send(self, status, payload):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        env = load_env()
        configured = bool(env.get("LIVEKIT_URL") and env.get("LIVEKIT_API_KEY") and env.get("LIVEKIT_API_SECRET"))

        if parsed.path == "/health":
            self._send(200, {"ok": True, "configured": configured})
            return

        if parsed.path != "/token":
            self._send(404, {"error": "not found"})
            return

        if not configured:
            self._send(503, {"error": "LiveKit not configured", "configured": False})
            return

        room = clean(query.get("room", ["ride"])[0], "ride")
        identity = clean(query.get("identity", ["rider"])[0], "rider")
        name = (query.get("name", [identity])[0] or identity)[:80]
        token = make_token(
            env["LIVEKIT_API_KEY"],
            env["LIVEKIT_API_SECRET"],
            room,
            identity,
            name,
        )
        self._send(200, {"token": token, "url": env["LIVEKIT_URL"], "room": room, "identity": identity})

    def log_message(self, fmt, *args):
        sys.stderr.write("[livekit-token] " + (fmt % args) + "\n")


if __name__ == "__main__":
    env = load_env()
    state = "configured" if env.get("LIVEKIT_URL") and env.get("LIVEKIT_API_KEY") and env.get("LIVEKIT_API_SECRET") else "NOT configured (client will fall back to simulation)"
    print("RideMate LiveKit token server")
    print("  .env:", ENV_PATH)
    print("  status:", state)
    print("  listening: http://0.0.0.0:%d" % PORT)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
