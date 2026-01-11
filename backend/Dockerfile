FROM python:3.12-slim-trixie
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

COPY . /app

# Disable development dependencies
ENV UV_NO_DEV=1

ENV HTTP_PROXY=http://proxy.th-wildau.de:8080
ENV HTTPS_PROXY=http://proxy.th-wildau.de:8080
ENV NO_PROXY=localhost,127.0.0.1

WORKDIR /app
RUN uv sync --locked

EXPOSE 8000

CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]