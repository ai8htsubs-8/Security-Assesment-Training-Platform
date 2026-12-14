"""Serve the single-learner build on this computer."""

import argparse
import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware


ROOT = Path(__file__).resolve().parents[1]


class TrainingFiles(StaticFiles):
    async def get_response(self, path, scope):
        # Let the React router handle deep links, but never mask missing API routes.
        if scope["path"].split("/", 2)[1] == "api":
            raise HTTPException(status_code=404)
        if not Path(path).suffix:
            path = "index.html"
        return await super().get_response(path, scope)


def create_app(root=ROOT):
    dist = root / "frontend" / "dist"
    if not (dist / "index.html").is_file():
        raise RuntimeError("Build the training frontend before starting the local server.")
    local = root / ".local"
    local.mkdir(exist_ok=True)
    database_url = "sqlite:///" + (local / "training.db").as_posix()
    # The project creates its SQLAlchemy engine when the database module loads.
    os.environ["DATABASE_URL"] = database_url
    from app.database.database import Base, SessionLocal, engine
    from app.core.deps import LEARNER
    from app.models.course import Course
    from app.models.user import User
    from app.routers import courses, training, users
    import seed_training_content

    if str(engine.url) != database_url:
        raise RuntimeError("Run the local training server in a separate Python process.")
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        learner = db.query(User).filter_by(**LEARNER).one_or_none()
        if learner is None:
            learner = User(**LEARNER, username="demo_employee", full_name="Learner",
                           department="Operations", is_active=True)
            db.add(learner)
        if not learner.is_active:
            raise RuntimeError("The local learner is inactive.")
        db.commit()
        needs_course = db.query(Course).first() is None
    if needs_course:
        seed_training_content.seed()

    app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.middleware("http")
    async def local_only(request: Request, call_next):
        if not request.client or request.client.host not in {"127.0.0.1", "::1"}:
            return PlainTextResponse("Local access only", status_code=403)
        if request.method not in {"GET", "HEAD"}:
            if request.headers.get("origin") != f"http://{request.headers.get('host')}":
                return PlainTextResponse("Same-origin requests only", status_code=403)
        response = await call_next(request)
        response.headers["X-Frame-Options"] = "DENY"
        return response

    for router in (users.router, courses.router, training.router):
        app.include_router(router, prefix="/api")

    @app.get("/health")
    def health():
        return {"status": "healthy"}

    app.mount("/", TrainingFiles(directory=dist))
    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    uvicorn.run(create_app(), host="127.0.0.1", port=args.port, proxy_headers=False,
                access_log=False)
