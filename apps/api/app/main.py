import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Mati-Tech Jobs API",
    description="API for the Mati-Tech Jobs platform.",
    version="0.1.0",
    docs_url="/docs",
    redoc_url=None,
)

configured_origins = os.getenv("WEB_ORIGIN", "http://localhost:3000")
allowed_origins = [
    origin.strip()
    for origin in configured_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)


@app.get("/health", tags=["operations"])
async def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "mati-tech-jobs-api", "version": "0.1.0"}


@app.get("/api/v1", tags=["meta"])
async def api_root() -> dict[str, str]:
    return {"message": "Mati-Tech Jobs API", "version": "v1"}
