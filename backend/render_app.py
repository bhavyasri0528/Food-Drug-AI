"""Render entry point: unchanged API under /api, built React UI at /."""
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles
from main import app as api

@asynccontextmanager
async def lifespan(_app):
    async with api.router.lifespan_context(api):
        yield

class SPAFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code == 404 and not Path(path).suffix:
                return await super().get_response("index.html", scope)
            raise

app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", api)
app.mount("/", SPAFiles(directory=Path(__file__).parent / "static", html=True), name="frontend")
