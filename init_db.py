import sqlite3

conn = sqlite3.connect("pharmacy.db")
cur = conn.cursor()

cur.execute("""
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    in_stock INTEGER NOT NULL,
    prescription_required INTEGER NOT NULL
)
""")

cur.execute("DELETE FROM products")

sample_products = [
    ("Paracetamol 500mg (15 tablets)", "Pain & Fever", 4.50, 1, 0),
    ("Ibuprofen 400mg (10 tablets)", "Pain & Fever", 5.00, 1, 0),
    ("Cetirizine 10mg (10 tablets)", "Allergy", 6.00, 0, 0),
    ("Vitamin D3 1000 IU (30 capsules)", "Supplements", 9.50, 1, 0),
    ("Amoxicillin 500mg (15 capsules)", "Antibiotic", 12.00, 1, 1),
    ("Oral Rehydration Salts (5 sachets)", "Hydration", 3.50, 1, 0),
]

cur.executemany(
    """
    INSERT INTO products (name, category, price, in_stock, prescription_required)
    VALUES (?, ?, ?, ?, ?)
    """,
    sample_products,
)

conn.commit()
conn.close()
print("Database pharmacy.db initialized successfully!")