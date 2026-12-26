# The server in a box, for testing it from outside and for moving to another host. Only the app goes in, never tests or keys.
FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f AS build
COPY pyproject.toml uv.lock /build/
WORKDIR /build
RUN pip install --no-cache-dir uv==0.11.17 && uv export --frozen --no-dev --no-emit-project -o need.txt \
 && pip install --no-cache-dir --require-hashes --prefix /packages -r need.txt

FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f
COPY --from=build /packages /usr/local
COPY app /server/app
WORKDIR /server
USER nobody
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PORT=8080
CMD ["sh", "-c", "exec uvicorn app.main:serve --factory --host 0.0.0.0 --port $PORT --no-access-log --no-server-header --timeout-graceful-shutdown 8"]
