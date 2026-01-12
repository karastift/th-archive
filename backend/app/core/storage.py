import uuid
from pathlib import Path

import boto3
from botocore.client import ClientError, Config

from app.core.config import settings
from app.exceptions.file_errors import (ObjectNotFoundException,
                                        UnsupportedFormatException)

s3_client = boto3.client(
    "s3",
    endpoint_url=settings.MINIO_ENDPOINT,
    aws_access_key_id=settings.MINIO_ROOT_USER,
    aws_secret_access_key=settings.MINIO_ROOT_PASSWORD,
    region_name="us-east-1",
    config=Config(signature_version="s3v4"),
)


def create_bucket_if_not_exists(bucket_name: str):

    existing_buckets = [b["Name"] for b in s3_client.list_buckets()["Buckets"]]

    if bucket_name not in existing_buckets:
        s3_client.create_bucket(Bucket=bucket_name)


def get_file_size(bucket: str, key: str):
    """Can throw ClientError"""

    obj_head = s3_client.head_object(Bucket=bucket, Key=key)

    return obj_head["ContentLength"]


def iter_s3_file(
    bucket: str, key: str, start: int, end: int, chunk_size: int = 1024 * 1024
):
    bytes_remaining = end - start + 1
    while bytes_remaining > 0:
        chunk_end = start + min(chunk_size, bytes_remaining) - 1
        response = s3_client.get_object(
            Bucket=bucket, Key=key, Range=f"bytes={start}-{chunk_end}"
        )
        data = response["Body"].read()
        yield data
        bytes_remaining -= len(data)
        start += len(data)


def delete_from_bucket(bucket: str, key: str):
    try:
        s3_client.delete_object(Bucket=bucket, Key=key)

    except ClientError as e:

        error_code = e.response["Error"]["Code"]

        if error_code != "NoSuchKey":
            raise ObjectNotFoundException(bucket, key)

        raise e


def generate_filename(file_name="") -> str:

    extension = Path(file_name.filename or "").suffix.lstrip(".")

    if not extension:
        raise UnsupportedFormatException(file_name)

    return f"{uuid.uuid4()}.{extension}"
