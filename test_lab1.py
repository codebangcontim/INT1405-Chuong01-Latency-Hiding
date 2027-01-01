#!/usr/bin/env python3
"""
Automated Unit Verification Test for Lab 1: Latency Hiding
Tests request parsing, server validation logic, and latency simulation directly.
"""
import io
import json
import time
from server import LatencyHidingHandler

class MockSocket:
    def __init__(self, data_bytes):
        self.rfile = io.BytesIO(data_bytes)
        self.wfile = io.BytesIO()

    def makefile(self, mode, *args, **kwargs):
        if 'r' in mode:
            return self.rfile
        return self.wfile

    def sendall(self, b):
        self.wfile.write(b)

    def recv(self, bufsize):
        return self.rfile.read(bufsize)

def simulate_http_post(path, payload_dict):
    body = json.dumps(payload_dict).encode('utf-8')
    request_text = (
        f"POST {path} HTTP/1.1\r\n"
        f"Host: localhost\r\n"
        f"Content-Type: application/json\r\n"
        f"Content-Length: {len(body)}\r\n"
        "\r\n"
    ).encode('utf-8') + body

    mock_sock = MockSocket(request_text)
    
    t0 = time.time()
    # We instantiate LatencyHidingHandler with mock
    handler = LatencyHidingHandler(mock_sock, ('127.0.0.1', 12345), None)
    elapsed_ms = (time.time() - t0) * 1000

    output = mock_sock.wfile.getvalue().decode('utf-8')
    headers, _, response_body = output.partition('\r\n\r\n')
    status_line = headers.split('\r\n')[0]
    status_code = int(status_line.split()[1])
    
    response_json = json.loads(response_body) if response_body else {}
    return status_code, response_json, elapsed_ms

def run_tests():
    print("[*] Running Lab 1 Unit Verification Suite...")

    # Test 1: Faulty registration data (too short username, invalid email, weak password, underage)
    bad_payload = {
        "username": "al",
        "email": "notanemail",
        "password": "123",
        "age": 12,
        "simulated_delay_ms": 150
    }
    status, data, elapsed = simulate_http_post('/api/register', bad_payload)
    print(f"[+] Test 1: Faulty data -> Status {status} in {elapsed:.2f} ms")
    assert status == 422, f"Expected 422, got {status}"
    assert data["success"] is False
    assert "username" in data["errors"]
    assert "email" in data["errors"]
    assert "password" in data["errors"]
    assert "age" in data["errors"]
    assert elapsed >= 140, f"Expected ~150ms delay, took {elapsed} ms"
    print("    -> Passed: All 4 validation rules correctly triggered.")

    # Test 2: Valid registration data
    good_payload = {
        "username": "alex_chen",
        "email": "alex.chen@ptit.edu.vn",
        "password": "SecureP@ssw0rd2026",
        "age": 22,
        "simulated_delay_ms": 100
    }
    status, data, elapsed = simulate_http_post('/api/register', good_payload)
    print(f"[+] Test 2: Valid data -> Status {status} in {elapsed:.2f} ms")
    assert status == 200, f"Expected 200, got {status}"
    assert data["success"] is True
    assert "registered successfully" in data["message"]
    assert elapsed >= 90, f"Expected ~100ms delay, took {elapsed} ms"
    print("    -> Passed: Valid registration accepted.")

    # Test 3: Zero-delay local baseline check
    zero_delay_payload = {
        "username": "al",
        "email": "notanemail",
        "password": "123",
        "age": 12,
        "simulated_delay_ms": 0
    }
    _, _, local_elapsed = simulate_http_post('/api/register', zero_delay_payload)
    print(f"[+] Test 3: Local CPU validation baseline: {local_elapsed:.3f} ms")
    print(f"[+] Latency Delta: Mode A WAN (~300ms) vs Mode B Client ({local_elapsed:.3f}ms) -> ~{300 / max(local_elapsed, 0.001):.0f}x speedup")

    print("\n[SUCCESS] Lab 1 verification completed successfully!\n")

if __name__ == '__main__':
    run_tests()

