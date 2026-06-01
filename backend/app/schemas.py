"""Pydantic schemas (request/response validation)."""
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ---------- Product ----------
class ProductBase(BaseModel):
    sku: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = None
    category: str | None = Field(None, max_length=100)
    price: float = Field(..., ge=0)
    stock: int = Field(..., ge=0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = None
    category: str | None = None
    price: float | None = Field(None, ge=0)
    stock: int | None = Field(None, ge=0)


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Customer ----------
class CustomerBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    phone: str | None = Field(None, max_length=40)
    address: str | None = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None
    address: str | None = None


class CustomerOut(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Orders ----------
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0)


class OrderCreate(BaseModel):
    customer_id: int
    items: list[OrderItemCreate] = Field(..., min_length=1)


class OrderStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|completed|cancelled)$")


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    quantity: int
    unit_price: float
    product: ProductOut


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_id: int
    status: str
    total_amount: float
    created_at: datetime
    customer: CustomerOut
    items: list[OrderItemOut]


# ---------- Dashboard ----------
class LowStockItem(BaseModel):
    id: int
    sku: str
    name: str
    stock: int


class TrendPoint(BaseModel):
    label: str          # e.g. "May 30"
    revenue: float
    orders: int


class StatusBreakdown(BaseModel):
    pending: int
    completed: int
    cancelled: int


class TopProduct(BaseModel):
    id: int
    sku: str
    name: str
    units_sold: int
    revenue: float


class RecentOrder(BaseModel):
    id: int
    customer_name: str
    total: float
    status: str
    created_at: datetime


class ActivityItem(BaseModel):
    kind: str           # "order" | "product" | "customer"
    text: str
    timestamp: datetime


class DashboardStats(BaseModel):
    # KPI values
    total_products: int
    total_customers: int
    total_orders: int
    total_revenue: float
    inventory_value: float
    low_stock_count: int
    # % change vs the previous 30-day window (positive = growth)
    revenue_change_pct: float
    orders_change_pct: float
    customers_change_pct: float
    products_change_pct: float
    # widgets
    status_breakdown: StatusBreakdown
    trend: list[TrendPoint]
    top_products: list[TopProduct]
    recent_orders: list[RecentOrder]
    recent_activity: list[ActivityItem]
    low_stock_items: list[LowStockItem]
