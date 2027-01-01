import os
import sqlite3
from dotenv import load_dotenv
from flask import Flask, g, jsonify, render_template, request
from flask_cors import CORS
from google import genai
from google.genai import types

# Load environment variables from .env
load_dotenv()

app = Flask(__name__)
CORS(app)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = "gemini-3.5-flash-lite"
MAX_HISTORY = 20
DATABASE = os.path.join(os.path.dirname(__file__), "pharmacy.db")

client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

BASE_SYSTEM_PROMPT = """
You are the friendly, concise customer support assistant for MediQuick Pharmacy, an online medicine shop.

Store Information:
- Hours: 24/7 online ordering; live pharmacist chat 8:00 AM – 10:00 PM daily.
- Delivery: Same-day delivery (2–4 hours) for orders placed before 6:00 PM; next-day delivery after 6:00 PM. Free delivery on orders over $25 (otherwise $3.99).
- Prescriptions: Prescription medicines require a valid doctor's prescription uploaded as a photo or PDF at checkout.
- Returns: Unopened OTC items can be returned within 7 days. Prescription medicines and temperature-sensitive items cannot be returned.

Current Product Inventory:
{inventory}

Strict Rules:
1. Keep replies short, helpful, and polite.
2. Only quote prices, stock status, and prescription requirements from the Current Product Inventory above. If an item is not listed, say you do not currently carry it.
3. NEVER diagnose medical conditions, recommend dosages, or prescribe medication. If a customer asks for medical advice or describes symptoms, advise them to consult a licensed doctor or pharmacist.
4. If asked about an order status, ask for their Order ID (e.g., MQ-12345) and let them know you can escalate it to the fulfillment team.
"""


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def load_inventory_text():
    try:
        rows = get_db().execute("SELECT * FROM products").fetchall()
    except sqlite3.Error:
        return "- Inventory data is temporarily unavailable."

    if not rows:
        return "- No products currently listed."

    lines = []
    for item in rows:
        status = "In Stock" if item["in_stock"] else "Out of Stock"
        rx = (
            "Prescription Required"
            if item["prescription_required"]
            else "Over-the-Counter (No prescription)"
        )
        lines.append(
            f"- {item['name']} ({item['category']}): ${item['price']:.2f} | {status} | {rx}"
        )
    return "\n".join(lines)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    if not client:
        return jsonify({"error": "GEMINI_API_KEY is missing in your .env file."}), 500

    data = request.get_json(silent=True) or {}
    history = data.get("messages", [])

    if not history:
        return jsonify({"error": "No messages provided."}), 400

    system_prompt = BASE_SYSTEM_PROMPT.format(inventory=load_inventory_text())

    # Convert chat history to Gemini's expected format ("assistant" -> "model")
    contents = []
    for msg in history[-MAX_HISTORY:]:
        role = "model" if msg.get("role") == "assistant" else "user"
        text = msg.get("content", "").strip()
        if text:
            contents.append(
                types.Content(role=role, parts=[types.Part.from_text(text=text)])
            )

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
            ),
        )
        return jsonify({"reply": response.text})
    except Exception as e:
        return jsonify({"error": f"Gemini API error: {str(e)}"}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)