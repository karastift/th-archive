import boto3
from botocore.client import Config

from app.core.config import settings

def get_s3_client():

    s3_client = boto3.client(
        "s3",
        endpoint_url=settings.MINIO_ENDPOINT,
        aws_access_key_id=settings.MINIO_ACCESS_KEY,
        aws_secret_access_key=settings.MINIO_SECRET_KEY,
        region_name="us-east-1",
        config=Config(signature_version="s3v4")
    )

    return s3_client


def create_bucket_if_not_exists(s3_client, bucket_name: str):

    existing_buckets = [b["Name"] for b in s3_client.list_buckets()["Buckets"]]

    if bucket_name not in existing_buckets:
        s3_client.create_bucket(Bucket=bucket_name)


def iter_s3_file(s3_client, bucket: str, key: str, start: int, end: int, chunk_size: int = 1024*1024):
    bytes_remaining = end - start + 1
    while bytes_remaining > 0:
        chunk_end = start + min(chunk_size, bytes_remaining) - 1
        response = s3_client.get_object(Bucket=bucket, Key=key, Range=f"bytes={start}-{chunk_end}")
        data = response["Body"].read()
        yield data
        bytes_remaining -= len(data)
        start += len(data)


s3_client = get_s3_client()