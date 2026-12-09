"""RideTogether API entry point.

Run from apps/backend:  python api.py --port 39197
CLI args are parsed only under __main__, so tests can import `app`.
"""

import argparse
import asyncio
import os
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from config.base import settings

# router name -> module in router/
ROUTER_MODULES = {
    "health": "health",
}

threadpool = ThreadPoolExecutor(
    thread_name_prefix="syncpool", max_workers=settings.MAX_THREADS_WORKERS
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    asyncio.get_running_loop().set_default_executor(threadpool)
    logger.info(f"{settings.APP_NAME} started ({settings.APP_ENV})")
    yield
    threadpool.shutdown(wait=False)


def create_app() -> FastAPI:
    application = FastAPI(title=settings.APP_NAME, lifespan=lifespan)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    enabled = settings.active_routers
    for router_name, module_name in ROUTER_MODULES.items():
        if not enabled or router_name in enabled:
            module = __import__(f"router.{module_name}", fromlist=["router"])
            application.include_router(module.router)
    return application


app = create_app()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=settings.APP_NAME)
    parser.add_argument("-p", "--port", type=int, default=39197)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--reload", action="store_true")
    args = parser.parse_args()

    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    uvicorn.run(
        "api:app" if args.reload else app,
        host=args.host,
        port=args.port,
        reload=args.reload,
    )
