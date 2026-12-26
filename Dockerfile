# The game and its server in one box, on one address. Only the built game and the app go in, never tests or keys.
FROM node:22-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS game
WORKDIR /game
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts contentPolicy.ts tsconfig*.json ./
COPY src src
COPY public public
# Public, not a secret: Google shows it to every visitor. The host passes the server's own setting in here.
ARG GOOGLE_CLIENT_ID
RUN test -n "$GOOGLE_CLIENT_ID" && VITE_CROWD=on VITE_GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID" npm run build

FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f AS build
COPY server/pyproject.toml server/uv.lock /build/
WORKDIR /build
RUN pip install --no-cache-dir uv==0.11.17 && uv export --frozen --no-dev --no-emit-project -o need.txt \
 && pip install --no-cache-dir --require-hashes --prefix /packages -r need.txt

FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f
COPY --from=build /packages /usr/local
COPY --from=game /game/dist /server/pages
COPY server/app /server/app
WORKDIR /server
USER nobody
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PORT=8080 PAGES=/server/pages
CMD ["sh", "-c", "exec uvicorn app.main:serve --factory --host 0.0.0.0 --port $PORT --no-access-log --no-server-header --timeout-graceful-shutdown 8"]
