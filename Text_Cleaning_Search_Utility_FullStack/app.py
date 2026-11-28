from flask import Flask, render_template, request, jsonify
import re
import string
import sqlite3
from datetime import datetime

app = Flask(__name__)
DB_NAME = "text_records.db"

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                original_text TEXT NOT NULL,
                cleaned_text TEXT NOT NULL,
                word_count INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

def clean_text(text, action):
    if action == "spaces":
        return re.sub(r"\s+", " ", text).strip()
    if action == "punctuation":
        return text.translate(str.maketrans("", "", string.punctuation))
    if action == "lowercase":
        return text.lower()
    if action == "duplicates":
        words = text.split()
        seen = set()
        result = []
        for word in words:
            key = word.casefold()
            if key not in seen:
                seen.add(key)
                result.append(word)
        return " ".join(result)
    if action == "all":
        text = re.sub(r"\s+", " ", text).strip()
        text = text.translate(str.maketrans("", "", string.punctuation))
        text = text.lower()
        words = text.split()
        seen = set()
        result = []
        for word in words:
            if word.casefold() not in seen:
                seen.add(word.casefold())
                result.append(word)
        return " ".join(result)
    return text

def get_stats(text):
    return {
        "words": len(text.split()),
        "characters": len(text),
        "characters_no_spaces": len(re.sub(r"\s", "", text)),
        "lines": len(text.splitlines()) if text else 0
    }

@app.route("/")
def home():
    return render_template("index.html")

@app.post("/api/clean")
def api_clean():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    action = data.get("action", "all")
    if not isinstance(text, str):
        return jsonify({"error": "Please provide text."}), 400
    cleaned = clean_text(text, action)
    return jsonify({"cleaned_text": cleaned, "stats": get_stats(cleaned)})

@app.post("/api/search")
def api_search():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    term = data.get("term", "").strip()
    if not isinstance(text, str) or not isinstance(term, str):
        return jsonify({"error": "Invalid search input."}), 400
    if not term:
        return jsonify({"error": "Enter a word to search."}), 400
    pattern = re.compile(r"(?<!\w)" + re.escape(term) + r"(?!\w)", re.IGNORECASE)
    matches = list(pattern.finditer(text))
    return jsonify({
        "count": len(matches),
        "term": term,
        "positions": [[m.start(), m.end()] for m in matches]
    })

@app.get("/api/records")
def api_records():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM records ORDER BY id DESC").fetchall()
    return jsonify([dict(row) for row in rows])

@app.post("/api/records")
def save_record():
    data = request.get_json(silent=True) or {}
    original = data.get("original_text", "")
    cleaned = data.get("cleaned_text", "")
    if not isinstance(original, str) or not isinstance(cleaned, str) or not cleaned.strip():
        return jsonify({"error": "Enter and clean some text before saving."}), 400
    count = len(cleaned.split())
    created_at = datetime.now().strftime("%d-%m-%Y %I:%M %p")
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO records (original_text, cleaned_text, word_count, created_at) VALUES (?, ?, ?, ?)",
            (original, cleaned, count, created_at)
        )
        record_id = cur.lastrowid
    return jsonify({"message": "Record saved successfully.", "id": record_id})

@app.get("/api/records/<int:record_id>")
def view_record(record_id):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM records WHERE id = ?", (record_id,)).fetchone()
    if row is None:
        return jsonify({"error": "Record not found."}), 404
    return jsonify(dict(row))

@app.delete("/api/records/<int:record_id>")
def delete_record(record_id):
    with get_db() as conn:
        conn.execute("DELETE FROM records WHERE id = ?", (record_id,))
    return jsonify({"message": "Record deleted."})

@app.delete("/api/records")
def delete_all_records():
    with get_db() as conn:
        conn.execute("DELETE FROM records")
    return jsonify({"message": "All records deleted."})

if __name__ == "__main__":
    init_db()
    print("Text Cleaning and Search Utility is running.")
    print("Open http://127.0.0.1:5000 in your browser.")
    app.run(debug=True)
