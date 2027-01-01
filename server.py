#!/usr/bin/env python3
"""
Lab 1: Architecting Latency Hiding
Lecture 01 - Distributed Systems Overview
Author: PTIT Distributed Systems Course

This server simulates a remote distributed web application with realistic
Wide-Area Network (WAN) latency. It demonstrates the performance penalty of
round-trip server-side validation vs. client-side pre-validation.
"""

import http.server
import socketserver
import json
import time
import os
import re
import urllib.parse

PORT = 8080
STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static')

# Simulated WAN Latency in seconds (default 300ms one-way = 600ms RTT)
DEFAULT_WAN_DELAY_SEC = 0.350

class LatencyHidingHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def do_POST(self):
        parsed_url = urllib.parse.urlparse(self.path)

        if parsed_url.path == '/api/register':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)

            try:
                payload = json.loads(post_data.decode('utf-8'))
            except Exception as e:
                self.send_error_response(400, "Invalid JSON payload", {"error": str(e)})
                return

            # Extract latency simulation override if provided
            simulated_delay = payload.get('simulated_delay_ms', None)
            if simulated_delay is not None:
                delay_sec = max(0.0, float(simulated_delay) / 1000.0)
            else:
                delay_sec = DEFAULT_WAN_DELAY_SEC

            # Simulate network transfer & server processing delay
            if delay_sec > 0:
                time.sleep(delay_sec)

            # Perform server-side validation
            username = payload.get('username', '').strip()
            email = payload.get('email', '').strip()
            password = payload.get('password', '')
            age = payload.get('age', None)

            errors = {}

            # Validation rule 1: Username length and characters
            if not username:
                errors['username'] = "Username is required."
            elif len(username) < 4:
                errors['username'] = f"Username must be at least 4 characters (got {len(username)})."
            elif not re.match(r'^[a-zA-Z0-9_]+$', username):
                errors['username'] = "Username can only contain alphanumeric characters and underscores."

            # Validation rule 2: Email format RFC 5322 simplified
            email_regex = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
            if not email:
                errors['email'] = "Email address is required."
            elif not re.match(email_regex, email):
                errors['email'] = "Invalid email address format (e.g., student@ptit.edu.vn)."

            # Validation rule 3: Password strength
            if not password:
                errors['password'] = "Password is required."
            elif len(password) < 8:
                errors['password'] = f"Password must be at least 8 characters (got {len(password)})."
            elif not re.search(r'[A-Z]', password):
                errors['password'] = "Password must include at least one uppercase letter (A-Z)."
            elif not re.search(r'[0-9]', password):
                errors['password'] = "Password must include at least one number (0-9)."
            elif not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
                errors['password'] = "Password must include at least one special character."

            # Validation rule 4: Age bounds
            if age is None or age == '':
                errors['age'] = "Age is required."
            else:
                try:
                    age_int = int(age)
                    if age_int < 18 or age_int > 120:
                        errors['age'] = f"Age must be between 18 and 120 (got {age_int})."
                except (ValueError, TypeError):
                    errors['age'] = "Age must be a valid integer."

            if errors:
                response = {
                    "success": False,
                    "status": "validation_failed",
                    "server_time_ms": int(time.time() * 1000),
                    "simulated_delay_ms": int(delay_sec * 1000),
                    "errors": errors
                }
                self.send_json_response(422, response)
            else:
                response = {
                    "success": True,
                    "status": "user_registered",
                    "server_time_ms": int(time.time() * 1000),
                    "simulated_delay_ms": int(delay_sec * 1000),
                    "message": f"User '{username}' registered successfully!"
                }
                self.send_json_response(200, response)
        else:
            self.send_error_response(404, "Endpoint not found")

    def send_json_response(self, code, data):
        body = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(body)

    def send_error_response(self, code, message, extra=None):
        data = {"success": False, "message": message}
        if extra:
            data.update(extra)
        self.send_json_response(code, data)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

def run_server():
    os.makedirs(STATIC_DIR, exist_ok=True)
    server_address = ('127.0.0.1', PORT)
    with socketserver.TCPServer(server_address, LatencyHidingHandler) as httpd:
        httpd.allow_reuse_address = True
        print(f"[+] Lab 1 Latency Hiding Server running at: http://127.0.0.1:{PORT}/")
        print(f"[+] Default simulated WAN round-trip latency: {int(DEFAULT_WAN_DELAY_SEC * 1000)} ms")
        print("[+] Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[*] Server stopping...")

if __name__ == '__main__':
    run_server()

