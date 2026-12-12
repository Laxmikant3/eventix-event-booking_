from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import config
from .dependencies import setup_database
from .routers import auth, bookings, events

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_database()
    # On Vercel each function instance starts with an empty /tmp, so seed the
    # demo catalogue on first request. Docker deployments seed in the entrypoint.
    if os.environ.get("VERCEL"):
        from .seed import seed

        seed()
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
        allow_origins=config.cors_origins(),
        allow_origin_regex=config.cors_origin_regex(),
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

    # Single-service deployments (Docker, Render, Railway, Fly) build the React
    # app into frontend/dist and let FastAPI serve it with SPA fallback.
    index_file = FRONTEND_DIST / "index.html"
    assets_dir = FRONTEND_DIST / "assets"
    if index_file.is_file():
        if assets_dir.is_dir():
            app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def serve_frontend(full_path: str):
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="Not found.")
            candidate = (FRONTEND_DIST / full_path).resolve()
            if full_path and candidate.is_file() and FRONTEND_DIST.resolve() in candidate.parents:
                return FileResponse(candidate)
            return FileResponse(index_file)

    return app


app = create_app()
