import os
from dotenv import load_dotenv

load_dotenv()

DTP_KEY = os.getenv("DTP_KEY", "")
HOLON_API_URL = os.getenv("HOLON_API_URL", "https://holon-api.ontomorph.com")
HOLON_KEY = os.getenv("HOLON_KEY", "")
INTERNAL_TOKEN = os.getenv("INTERNAL_TOKEN", "flagpoint_internal_secret_key")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./flagpoint.db")
