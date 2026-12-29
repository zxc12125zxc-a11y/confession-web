FROM python:3.12-slim

WORKDIR /app

RUN adduser --disabled-password --gecos "" appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app

COPY schema.sql ./
COPY backend ./backend
COPY frontend ./frontend

USER appuser

ENV PORT=8000 \
    HOST=0.0.0.0 \
    DATABASE_URL=/app/data/confession.db

EXPOSE 8000

CMD ["python3", "-m", "backend.app"]
