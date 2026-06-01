"""Order endpoints.

Core business rules implemented here:
  * An order must reference an existing customer.
  * Every line item must reference an existing product.
  * Stock is validated BEFORE the order is committed: an order cannot be
    created if any product has insufficient stock.
  * On success, stock is automatically reduced for every product.
  * The whole operation is atomic — if anything fails, nothing is written
    (no partial stock reduction, no orphan order).
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/api/orders", tags=["orders"])


def _load_order(db: Session, order_id: int) -> models.Order | None:
    return (
        db.query(models.Order)
        .options(
            selectinload(models.Order.customer),
            selectinload(models.Order.items).selectinload(models.OrderItem.product),
        )
        .filter(models.Order.id == order_id)
        .first()
    )


@router.get("", response_model=list[schemas.OrderOut])
def list_orders(db: Session = Depends(get_db)):
    return (
        db.query(models.Order)
        .options(
            selectinload(models.Order.customer),
            selectinload(models.Order.items).selectinload(models.OrderItem.product),
        )
        .order_by(models.Order.created_at.desc())
        .all()
    )


@router.get("/{order_id}", response_model=schemas.OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return order


@router.post("", response_model=schemas.OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: schemas.OrderCreate, db: Session = Depends(get_db)):
    # 1. Validate customer exists.
    customer = db.get(models.Customer, payload.customer_id)
    if not customer:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Customer not found")

    # 2. Merge duplicate product lines so quantities are checked correctly.
    requested: dict[int, int] = {}
    for item in payload.items:
        requested[item.product_id] = requested.get(item.product_id, 0) + item.quantity

    # 3. Lock & validate every product's stock BEFORE writing anything.
    products: dict[int, models.Product] = {}
    for product_id, qty in requested.items():
        product = db.get(models.Product, product_id)
        if not product:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND, f"Product {product_id} not found"
            )
        if product.stock < qty:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"Insufficient stock for '{product.name}' (SKU {product.sku}): "
                f"requested {qty}, available {product.stock}",
            )
        products[product_id] = product

    # 4. All checks passed — build the order, reduce stock atomically.
    order = models.Order(customer_id=customer.id, status="confirmed", total_amount=0)
    db.add(order)
    db.flush()  # obtain order.id without committing

    total = 0.0
    for product_id, qty in requested.items():
        product = products[product_id]
        product.stock -= qty  # automatic stock reduction
        line_total = float(product.price) * qty
        total += line_total
        db.add(
            models.OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=qty,
                unit_price=product.price,
            )
        )

    order.total_amount = total
    db.commit()
    return _load_order(db, order.id)


def _restock(db: Session, order: models.Order) -> None:
    for item in order.items:
        product = db.get(models.Product, item.product_id)
        if product:
            product.stock += item.quantity  # return stock to inventory


@router.patch("/{order_id}/cancel", response_model=schemas.OrderOut)
def cancel_order(order_id: int, db: Session = Depends(get_db)):
    """Cancel an order and restock the products (bonus business logic)."""
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    if order.status == "cancelled":
        raise HTTPException(status.HTTP_409_CONFLICT, "Order is already cancelled")
    _restock(db, order)
    order.status = "cancelled"
    db.commit()
    return _load_order(db, order.id)


@router.patch("/{order_id}/status", response_model=schemas.OrderOut)
def update_status(
    order_id: int, payload: schemas.OrderStatusUpdate, db: Session = Depends(get_db)
):
    """Move an order through its lifecycle: pending -> completed / cancelled.

    Cancelling restocks inventory. A cancelled order cannot be reactivated
    (that would silently re-deduct stock), so we reject those transitions.
    """
    order = _load_order(db, order_id)
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")

    new_status = payload.status
    if new_status == order.status:
        return order

    if order.status == "cancelled":
        raise HTTPException(
            status.HTTP_409_CONFLICT, "A cancelled order cannot be reactivated"
        )

    if new_status == "cancelled":
        _restock(db, order)

    order.status = new_status
    db.commit()
    return _load_order(db, order.id)
