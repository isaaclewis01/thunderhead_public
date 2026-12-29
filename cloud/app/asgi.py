"""Production ASGI entry point. Invalid or missing configuration prevents startup."""
from .main import create_app

app = create_app()
