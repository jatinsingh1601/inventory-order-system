"""End-to-end API tests covering every business rule.

Run with:  pytest -q
Uses an isolated in-memory SQLite DB so it never touches real data.
"""
import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Point the app at an in-memory DB BEFORE importing it.
os.environ["DATABASE_URL"] = "sqlite://"

from app import database  # noqa: E402

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
database.engine = test_engine
database.SessionLocal = TestingSession

from app.main import app  # noqa: E402
from app.database import Base, get_db  # noqa: E402


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


client = TestClient(app)


def _make_product(stock=10, sku="SKU-T-1", price=5.0):
    return client.post("/api/products", json={
        "sku": sku, "name": "Test Widget", "price": price, "stock": stock,
    })


def _make_customer(email="t@example.com"):
    return client.post("/api/customers", json={"name": "Tester", "email": email})


def test_health():
    assert client.get("/health").json()["status"] == "healthy"


def test_unique_sku():
    assert _make_product(sku="DUP").status_code == 201
    r = _make_product(sku="DUP")
    assert r.status_code == 409


def test_unique_email():
    assert _make_customer(email="dup@example.com").status_code == 201
    r = _make_customer(email="dup@example.com")
    assert r.status_code == 409


def test_order_reduces_stock():
    p = _make_product(stock=10, sku="S1").json()
    c = _make_customer(email="a@example.com").json()
    r = client.post("/api/orders", json={
        "customer_id": c["id"],
        "items": [{"product_id": p["id"], "quantity": 3}],
    })
    assert r.status_code == 201
    assert r.json()["total_amount"] == 15.0
    # stock reduced from 10 -> 7
    assert client.get(f"/api/products/{p['id']}").json()["stock"] == 7


def test_order_rejected_when_insufficient_stock():
    p = _make_product(stock=2, sku="S2").json()
    c = _make_customer(email="b@example.com").json()
    r = client.post("/api/orders", json={
        "customer_id": c["id"],
        "items": [{"product_id": p["id"], "quantity": 5}],
    })
    assert r.status_code == 409
    # stock unchanged — no partial reduction
    assert client.get(f"/api/products/{p['id']}").json()["stock"] == 2


def test_cancel_order_restocks():
    p = _make_product(stock=10, sku="S3").json()
    c = _make_customer(email="c@example.com").json()
    order = client.post("/api/orders", json={
        "customer_id": c["id"],
        "items": [{"product_id": p["id"], "quantity": 4}],
    }).json()
    assert client.get(f"/api/products/{p['id']}").json()["stock"] == 6
    client.patch(f"/api/orders/{order['id']}/cancel")
    assert client.get(f"/api/products/{p['id']}").json()["stock"] == 10


def test_dashboard():
    _make_product(stock=3, sku="LOW")  # below threshold
    r = client.get("/api/dashboard").json()
    assert r["total_products"] == 1
    assert r["low_stock_count"] == 1
