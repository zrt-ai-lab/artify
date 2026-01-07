import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.app.config import settings
from backend.app.api.v1 import parse, templates, generate, history, assets, content_generate, chat_image, ppt, article

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

@app.get("/")
def root():
    return {"message": "Welcome to AI News Cover Platform API"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

app.include_router(parse.router, prefix=settings.API_V1_STR, tags=["Parse"])
app.include_router(templates.router, prefix=settings.API_V1_STR, tags=["Templates"])
app.include_router(generate.router, prefix=settings.API_V1_STR, tags=["Generate"])
app.include_router(history.router, prefix=f"{settings.API_V1_STR}/history", tags=["History"])
app.include_router(assets.router, prefix=f"{settings.API_V1_STR}/assets", tags=["Assets"])
app.include_router(content_generate.router, prefix=settings.API_V1_STR, tags=["Content Generate"])
app.include_router(chat_image.router, prefix=f"{settings.API_V1_STR}/chat-image", tags=["Chat Image"])
app.include_router(ppt.router, prefix=f"{settings.API_V1_STR}/ppt", tags=["PPT Generator"])
app.include_router(article.router, prefix=settings.API_V1_STR, tags=["Article Illustrator"])

# Mount static files
static_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "generated")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static/generated", StaticFiles(directory=static_dir), name="generated")

# Mount template thumbnails static files
templates_thumbnails_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "templates", "thumbnails")
os.makedirs(templates_thumbnails_dir, exist_ok=True)
app.mount("/static/templates/thumbnails", StaticFiles(directory=templates_thumbnails_dir), name="template_thumbnails")

# Mount assets static files
assets_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "assets")
os.makedirs(assets_dir, exist_ok=True)
app.mount("/static/assets", StaticFiles(directory=assets_dir), name="assets")

# Mount PPT static files
ppt_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "ppt")
os.makedirs(ppt_dir, exist_ok=True)
app.mount("/static/ppt", StaticFiles(directory=ppt_dir), name="ppt")

# Mount exports static files
exports_dir = os.path.join(settings.LOCAL_STORAGE_PATH, "exports")
os.makedirs(exports_dir, exist_ok=True)
app.mount("/static/exports", StaticFiles(directory=exports_dir), name="exports")
