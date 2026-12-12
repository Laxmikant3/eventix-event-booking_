from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .dependencies import setup_database
from .routers import auth, bookings, events


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_database()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Eventix - Event Ticket Booking API",
        description="REST API for the Eventix event ticket booking experience.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(events.router)
    app.include_router(bookings.router)

    @app.get("/api/health")
    def health():
        return {"status": "ok", "service": "eventix"}

    return app


app = create_app()
