"""Customer endpoints. Business rule: email must be unique."""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("", response_model=list[schemas.CustomerOut])
def list_customers(
    search: str | None = Query(None), db: Session = Depends(get_db)
):
    q = db.query(models.Customer)
    if search:
        like = f"%{search.lower()}%"
        q = q.filter(
            (models.Customer.name.ilike(like)) | (models.Customer.email.ilike(like))
        )
    return q.order_by(models.Customer.created_at.desc()).all()


@router.get("/{customer_id}", response_model=schemas.CustomerOut)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.get(models.Customer, customer_id)
    if not customer:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Customer not found")
    return customer


@router.post("", response_model=schemas.CustomerOut, status_code=status.HTTP_201_CREATED)
def create_customer(payload: schemas.CustomerCreate, db: Session = Depends(get_db)):
    # Business rule: unique email
    exists = (
        db.query(models.Customer)
        .filter(models.Customer.email == payload.email)
        .first()
    )
    if exists:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"A customer with email '{payload.email}' already exists"
        )
    customer = models.Customer(**payload.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.put("/{customer_id}", response_model=schemas.CustomerOut)
def update_customer(
    customer_id: int, payload: schemas.CustomerUpdate, db: Session = Depends(get_db)
):
    customer = db.get(models.Customer, customer_id)
    if not customer:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Customer not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    db.commit()
    db.refresh(customer)
    return customer


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.get(models.Customer, customer_id)
    if not customer:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Customer not found")
    if customer.orders:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Cannot delete a customer with existing orders",
        )
    db.delete(customer)
    db.commit()
