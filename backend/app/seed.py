"""Idempotent seed data so the deployed app is never empty on first load."""
import random
from datetime import datetime, timedelta, timezone

from .database import SessionLocal
from . import models


SEED_PRODUCTS = [
    dict(sku="SKU-LAP-001", name="Aurora 14 Laptop", category="Electronics",
         description="Ultralight 14\" laptop, 16GB RAM, 512GB SSD.", price=1099.00, stock=25),
    dict(sku="SKU-MOU-002", name="Glide Wireless Mouse", category="Accessories",
         description="Silent-click ergonomic wireless mouse.", price=24.99, stock=120),
    dict(sku="SKU-KEY-003", name="Mecha Pro Keyboard", category="Accessories",
         description="Hot-swappable mechanical keyboard, RGB.", price=89.50, stock=8),
    dict(sku="SKU-MON-004", name="ClearView 27 Monitor", category="Electronics",
         description="27\" QHD 144Hz IPS monitor.", price=299.00, stock=14),
    dict(sku="SKU-HUB-005", name="PortMax USB-C Hub", category="Accessories",
         description="7-in-1 USB-C hub with HDMI & PD.", price=39.99, stock=5),
    dict(sku="SKU-CHR-006", name="ErgoLift Office Chair", category="Furniture",
         description="Adjustable lumbar-support mesh chair.", price=189.00, stock=30),
]

SEED_CUSTOMERS = [
    dict(name="Ada Lovelace", email="ada@example.com", phone="+1-202-555-0143",
         address="12 Analytical Ave, London"),
    dict(name="Grace Hopper", email="grace@example.com", phone="+1-202-555-0177",
         address="40 Compiler St, NY"),
    dict(name="Alan Turing", email="alan@example.com", phone="+44-20-7946-0958",
         address="8 Enigma Rd, Manchester"),
]


def _seed_orders(db):
    """Create a spread of historical orders so the dashboard shows trends."""
    products = db.query(models.Product).all()
    customers = db.query(models.Customer).all()
    if not products or not customers:
        return

    rng = random.Random(42)  # deterministic demo data
    now = datetime.now(timezone.utc)
    statuses = ["completed", "completed", "completed", "pending", "cancelled"]

    for days_ago in range(13, -1, -1):
        # 0–2 orders per day
        for _ in range(rng.randint(0, 2)):
            customer = rng.choice(customers)
            status = rng.choice(statuses)
            created = now - timedelta(days=days_ago, hours=rng.randint(0, 12))
            order = models.Order(
                customer_id=customer.id, status=status, total_amount=0, created_at=created
            )
            db.add(order)
            db.flush()

            total = 0.0
            for product in rng.sample(products, rng.randint(1, 3)):
                qty = rng.randint(1, 3)
                if product.stock < qty:
                    continue
                # cancelled orders never reduced stock (or were restocked)
                if status != "cancelled":
                    product.stock -= qty
                total += float(product.price) * qty
                db.add(models.OrderItem(
                    order_id=order.id, product_id=product.id,
                    quantity=qty, unit_price=product.price,
                ))
            order.total_amount = total
    db.commit()


def seed():
    db = SessionLocal()
    try:
        if db.query(models.Product).count() == 0:
            db.add_all(models.Product(**p) for p in SEED_PRODUCTS)
        if db.query(models.Customer).count() == 0:
            db.add_all(models.Customer(**c) for c in SEED_CUSTOMERS)
        db.commit()
        if db.query(models.Order).count() == 0:
            _seed_orders(db)
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    print("Seed data inserted.")
