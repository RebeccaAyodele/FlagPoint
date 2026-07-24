from fastapi import Header, HTTPException, status
from app.config import INTERNAL_TOKEN


def verify_internal_token(x_internal_token: str = Header(default=None)) -> None:
    if not x_internal_token or x_internal_token != INTERNAL_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid internal service token",
        )
