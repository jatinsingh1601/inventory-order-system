"""FastAPI application entry point."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, engine
from .routers import products, customers, orders, dashboard
from .seed import seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup (safe to run repeatedly) and load seed data.
    Base.metadata.create_all(bind=engine)
    try:
        seed()
    except Exception as exc:  # seeding should never crash the app
        print(f"[seed] skipped: {exc}")
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="StockFlow — Inventory & Order Management System API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)
app.include_router(dashboard.router)


@app.get("/", tags=["health"])
def root():
    return {"app": settings.APP_NAME, "version": settings.APP_VERSION, "status": "ok"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "healthy"}
