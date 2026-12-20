from urllib.parse import quote

import boto3
from botocore.config import Config

from app.core.config import settings


def get_r2_client():
    """Create a boto3 S3-compatible client for Cloudflare R2."""
    if not settings.R2_ACCOUNT_ID or not settings.R2_ACCESS_KEY_ID or not settings.R2_SECRET_ACCESS_KEY:
        raise ValueError("Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are not configured in .env")

    endpoint_url = f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4"),
        region_name="auto",
    )


def build_r2_public_url(object_key: str) -> str:
    """Build the public URL for an object stored in Cloudflare R2."""
    base = settings.R2_PUBLIC_URL.rstrip("/")
    key = quote(object_key.lstrip("/"), safe="/")
    return f"{base}/{key}" if base else key
