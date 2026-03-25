"""
SalesEye – Python Backend (db.py)
===================================
Simulated JSON-file database for SP location records.

File structure (backend/data/locations.json):
{
  "SP01": {
    "spId":      "SP01",
    "name":      "Arjun Sharma",
    "address":   "Andheri West, Mumbai, Maharashtra",
    "lat":       19.1136,
    "lng":       72.8697,
    "updatedAt": "2025-03-24T10:30:00.000Z"
  },
  ...
}

Usage:
  python db.py                          # run the API server
  curl http://localhost:5000/locations  # get all SP locations
"""

import json
import os
import requests
from pathlib import Path
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS

# ── Setup ───────────────────────────────────────────────────────────────────

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)
LOCATIONS_FILE = DATA_DIR / "locations.json"

# Fast2SMS Configuration
# Get your API key from https://www.fast2sms.com/
# Example: "qwertyuiopasdfghjklzxcvbnm1234567890"
SMS_API_KEY = "DagOH5Bt89yjisNTqF7GvCxP30RW1VurAhfELU6ldQoMbKIwSngu2wCaL5IUsKDe8nGWVpXfqMi1jExk"

# Initialise empty DB file if it doesn't exist
if not LOCATIONS_FILE.exists():
    LOCATIONS_FILE.write_text("{}")

app = Flask(__name__)
CORS(app)  # allow React frontend on localhost:3000

# ── OTP Store (In-memory for simulation) ───────────────────────────────────
# In a real app, use Redis or a DB with TTL
otp_store = {}

def send_fast2sms(phone: str, code: str):
    """Sends a real SMS using Fast2SMS API."""
    if not SMS_API_KEY or "YOUR_FAST" in SMS_API_KEY:
        print("\n[WARNING] SMS_API_KEY not configured. Falling back to console log.")
        return False, "API Key missing"
    
    url = "https://www.fast2sms.com/dev/bulkV2"
    
    # Using 'q' (Quick SMS) route instead of 'otp' to avoid website verification requirement
    payload = {
        "message": f"Your SalesEye verification code is: {code}",
        "language": "english",
        "route": "q",
        "numbers": phone,
    }
    
    headers = {
        "authorization": SMS_API_KEY,
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        res_data = response.json()
        print(f"\n[FAST2SMS] Response: {res_data}")
        return res_data.get("return", False), res_data.get("message", "API Error")
    except Exception as e:
        print(f"\n[FAST2SMS] Exception: {str(e)}")
        return False, str(e)

@app.route("/otp/send", methods=["POST"])
def send_otp():
    """Generate and send a unique 4-digit OTP."""
    body = request.get_json()
    phone = body.get("phone")
    if not phone or len(phone) != 10:
        return jsonify({"error": "Valid 10-digit phone number required"}), 400
    
    import random
    code = f"{random.randint(1000, 9999)}"
    otp_store[phone] = code
    
    # Send real SMS
    success, msg = send_fast2sms(phone, code)
    
    # Always log to console for development
    print(f"\n[SYSTEM] OTP {code} generated for +91 {phone} | SMS API: {msg}")
    
    # We return the code in response only if API key is missing (for easy testing)
    # If API key is present, we don't return code for security.
    resp_data = {
        "success": True, 
        "message": f"OTP sent successfully via Fast2SMS ({msg})" if success else f"OTP generated (SMS failed: {msg})"
    }
    
    if not success:
        resp_data["code"] = code # fallback for testing
        
    return jsonify(resp_data), 200

@app.route("/otp/verify", methods=["POST"])
def verify_otp():
    """Verify the provided OTP for a phone number."""
    body = request.get_json()
    phone = body.get("phone")
    code = body.get("code")
    
    if not phone or not code:
        return jsonify({"error": "Phone and code required"}), 400
    
    stored_code = otp_store.get(phone)
    if stored_code and stored_code == code:
        # Success! Remove OTP so it's one-time use
        del otp_store[phone]
        return jsonify({"success": True, "message": "Verification successful"}), 200
    
    return jsonify({"success": False, "message": "Invalid or expired OTP"}), 400


# ── Helpers ──────────────────────────────────────────────────────────────────

def read_db() -> dict:
    try:
        return json.loads(LOCATIONS_FILE.read_text())
    except Exception:
        return {}

def write_db(data: dict):
    LOCATIONS_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False))


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/locations", methods=["GET"])
def get_all_locations():
    """Return all SP location records."""
    return jsonify(read_db())


@app.route("/locations/<sp_id>", methods=["GET"])
def get_location(sp_id: str):
    """Return a single SP's last location."""
    db = read_db()
    record = db.get(sp_id)
    if not record:
        return jsonify({"error": f"{sp_id} not found"}), 404
    return jsonify(record)


@app.route("/locations", methods=["POST"])
def upsert_location():
    """
    Create or update an SP's location record.
    Expected JSON body:
    {
      "spId":    "SP01",
      "name":    "Arjun Sharma",
      "address": "Andheri West, Mumbai, Maharashtra",
      "lat":     19.1136,
      "lng":     72.8697
    }
    """
    body = request.get_json()
    required = ["spId", "name", "address", "lat", "lng"]
    missing  = [k for k in required if k not in body]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 400

    db = read_db()
    db[body["spId"]] = {
        "spId":      body["spId"],
        "name":      body["name"],
        "address":   body["address"],
        "lat":       float(body["lat"]),
        "lng":       float(body["lng"]),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    write_db(db)
    print(f"[{datetime.now().strftime('%H:%M:%S')}] Location updated: {body['spId']} → {body['address']}")
    return jsonify(db[body["spId"]]), 200


@app.route("/locations/<sp_id>", methods=["DELETE"])
def delete_location(sp_id: str):
    """Remove an SP's location record (called on logout)."""
    db = read_db()
    if sp_id in db:
        del db[sp_id]
        write_db(db)
        return jsonify({"deleted": sp_id}), 200
    return jsonify({"error": f"{sp_id} not found"}), 404


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "records": len(read_db())}), 200


# ── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("SalesEye Location DB Server")
    print(f"  Data file : {LOCATIONS_FILE}")
    print(f"  Listening : http://localhost:5000")
    print(f"  Endpoints :")
    print(f"    GET    /locations           — all SP locations")
    print(f"    GET    /locations/<sp_id>   — single SP location")
    print(f"    POST   /locations           — upsert location")
    print(f"    DELETE /locations/<sp_id>   — remove on logout")
    print(f"    GET    /health              — health check")
    app.run(host="0.0.0.0", port=5000, debug=True)