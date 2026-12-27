"""Process entry for a separately installed production API. Run from its backend."""
import os
import sys
from pathlib import Path

if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(Path.cwd()))
    import uvicorn
    from api.app import app
    from api.routers import pipelines
    from config import settings
    from pipelines.utils import TEMPLATE_FIELD_DEFAULTS
    from starlette.responses import JSONResponse

    TEMPLATE_FIELD_DEFAULTS.update(
        author="小貅", signature="小貅", describe="影像创作 · Xiu Studio", brand="Xiu Studio",
        title="海风来信", text="沿着海岸线，去找夏天。", subtitle="小貅的影像日记",
    )
    cover = root / "docs" / "media" / "coast.png"
    if cover.is_file():
        pipelines.DEMO_IMAGE_PATH = str(cover)

    @app.middleware("http")
    async def loopback_only(request, call_next):
        host = request.headers.get("host", "")
        origin = request.headers.get("origin", "")
        port = settings.PORT
        local = {f"127.0.0.1:{port}", f"localhost:{port}"}
        valid = {"http://" + h for h in local} | {os.environ["SFA_CORS_ORIGINS"]}
        if host not in local or (origin and origin not in valid):
            return JSONResponse({"detail": "请从本机创作台访问"}, status_code=403)
        response = await call_next(request)
        if request.url.path.startswith("/api/pipelines/standard/templates/"):
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; style-src 'unsafe-inline'; img-src data:; "
                "script-src 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'")
        return response

    uvicorn.run(app, host="127.0.0.1", port=settings.PORT, access_log=False)
