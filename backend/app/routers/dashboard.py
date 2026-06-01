"""Dashboard / analytics endpoint.

All aggregation is done in Python (not DB-specific SQL) so the exact same
code runs on both SQLite (local dev) and PostgreSQL (production) without
relying on date_trunc / interval functions.
"""
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..config import settings
from .. import models, schemas

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

TREND_DAYS = 14


def _aware(dt: datetime) -> datetime:
    """Normalise possibly-naive DB datetimes to UTC-aware."""
    if dt is None:
        return datetime.now(timezone.utc)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _pct_change(current: float, previous: float) -> float:
    if previous <= 0:
        return 100.0 if current > 0 else 0.0
    return round((current - previous) / previous * 100, 1)


@router.get("", response_model=schemas.DashboardStats)
def dashboard(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    window = timedelta(days=30)
    prev_start = now - 2 * window
    cur_start = now - window

    # ---- pull data once ----
    orders = (
        db.query(models.Order)
        .options(
            selectinload(models.Order.customer),
            selectinload(models.Order.items).selectinload(models.OrderItem.product),
        )
        .all()
    )
    products = db.query(models.Product).all()
    customers = db.query(models.Customer).all()

    active_orders = [o for o in orders if o.status != "cancelled"]

    # ---- KPI totals ----
    total_products = len(products)
    total_customers = len(customers)
    total_orders = len(orders)
    total_revenue = float(sum(float(o.total_amount) for o in active_orders))
    inventory_value = float(sum(float(p.price) * p.stock for p in products))

    low_stock = sorted(
        [p for p in products if p.stock <= settings.LOW_STOCK_THRESHOLD],
        key=lambda p: p.stock,
    )

    # ---- deltas: last 30d vs prior 30d ----
    def in_window(dt, start, end):
        d = _aware(dt)
        return start <= d < end

    cur_rev = sum(float(o.total_amount) for o in active_orders if in_window(o.created_at, cur_start, now))
    prev_rev = sum(float(o.total_amount) for o in active_orders if in_window(o.created_at, prev_start, cur_start))
    cur_ord = sum(1 for o in orders if in_window(o.created_at, cur_start, now))
    prev_ord = sum(1 for o in orders if in_window(o.created_at, prev_start, cur_start))
    cur_cust = sum(1 for c in customers if in_window(c.created_at, cur_start, now))
    prev_cust = sum(1 for c in customers if in_window(c.created_at, prev_start, cur_start))
    cur_prod = sum(1 for p in products if in_window(p.created_at, cur_start, now))
    prev_prod = sum(1 for p in products if in_window(p.created_at, prev_start, cur_start))

    # ---- status breakdown ----
    counts = defaultdict(int)
    for o in orders:
        counts[o.status] += 1
    status_breakdown = schemas.StatusBreakdown(
        pending=counts.get("pending", 0),
        completed=counts.get("completed", 0),
        cancelled=counts.get("cancelled", 0),
    )

    # ---- daily trend (last 14 days) ----
    day_rev = defaultdict(float)
    day_cnt = defaultdict(int)
    for o in active_orders:
        key = _aware(o.created_at).date()
        day_rev[key] += float(o.total_amount)
        day_cnt[key] += 1
    trend = []
    for i in range(TREND_DAYS - 1, -1, -1):
        d = (now - timedelta(days=i)).date()
        trend.append(schemas.TrendPoint(
            label=d.strftime("%b %d"),
            revenue=round(day_rev.get(d, 0.0), 2),
            orders=day_cnt.get(d, 0),
        ))

    # ---- top selling products ----
    sold_units = defaultdict(int)
    sold_rev = defaultdict(float)
    prod_ref = {}
    for o in active_orders:
        for it in o.items:
            sold_units[it.product_id] += it.quantity
            sold_rev[it.product_id] += float(it.unit_price) * it.quantity
            prod_ref[it.product_id] = it.product
    top_products = sorted(
        [
            schemas.TopProduct(
                id=pid, sku=prod_ref[pid].sku, name=prod_ref[pid].name,
                units_sold=sold_units[pid], revenue=round(sold_rev[pid], 2),
            )
            for pid in sold_units
        ],
        key=lambda t: t.units_sold, reverse=True,
    )[:5]

    # ---- recent orders ----
    recent_orders = [
        schemas.RecentOrder(
            id=o.id, customer_name=o.customer.name,
            total=float(o.total_amount), status=o.status, created_at=o.created_at,
        )
        for o in sorted(orders, key=lambda o: _aware(o.created_at), reverse=True)[:6]
    ]

    # ---- activity feed (orders + products + customers, newest first) ----
    activity = []
    for o in orders:
        activity.append((_aware(o.created_at), schemas.ActivityItem(
            kind="order", text=f"Order #{o.id} placed by {o.customer.name}",
            timestamp=o.created_at)))
    for p in products:
        activity.append((_aware(p.created_at), schemas.ActivityItem(
            kind="product", text=f"Product added: {p.name}", timestamp=p.created_at)))
    for c in customers:
        activity.append((_aware(c.created_at), schemas.ActivityItem(
            kind="customer", text=f"New customer: {c.name}", timestamp=c.created_at)))
    activity.sort(key=lambda x: x[0], reverse=True)
    recent_activity = [a for _, a in activity[:8]]

    return schemas.DashboardStats(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        total_revenue=round(total_revenue, 2),
        inventory_value=round(inventory_value, 2),
        low_stock_count=len(low_stock),
        revenue_change_pct=_pct_change(cur_rev, prev_rev),
        orders_change_pct=_pct_change(cur_ord, prev_ord),
        customers_change_pct=_pct_change(cur_cust, prev_cust),
        products_change_pct=_pct_change(cur_prod, prev_prod),
        status_breakdown=status_breakdown,
        trend=trend,
        top_products=top_products,
        recent_orders=recent_orders,
        recent_activity=recent_activity,
        low_stock_items=[
            schemas.LowStockItem(id=p.id, sku=p.sku, name=p.name, stock=p.stock)
            for p in low_stock
        ],
    )
