from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base, SessionLocal
from app.routers import clinics, encounters, internal
from app.seed_data import seed_initial_data

# Create DB tables
Base.metadata.create_all(bind=engine)

# Seed initial clinic & baseline data
db = SessionLocal()
try:
    seed_initial_data(db)
finally:
    db.close()

app = FastAPI(
    title="FlagPoint - Python/FastAPI Backend",
    description="Owns encounters, clinics, twins, HOLON normalization, and seed data",
    version="1.0.0"
)

# Enable CORS for Frontend & Node Backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(clinics.router)
app.include_router(encounters.router)
app.include_router(internal.router)

@app.get("/")
def root():
    return {
        "service": "backend-fastapi",
        "status": "running",
        "docs": "/docs"
    }
