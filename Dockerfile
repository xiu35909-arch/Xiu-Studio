FROM node:22-bookworm-slim AS node
FROM python:3.12-slim-bookworm AS base
WORKDIR /opt/studio
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 XIU_HOME=/data XIU_UI_PORT=8979
RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources \
    && apt-get -o Acquire::Retries=3 update \
    && apt-get install -y --no-install-recommends espeak-ng \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --disable-pip-version-check --no-cache-dir -r requirements.txt
FROM base AS production-deps
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && pip install --disable-pip-version-check --no-cache-dir uv \
    && apt-get -o Acquire::Retries=3 update \
    && apt-get install -y --no-install-recommends git ffmpeg fonts-noto-cjk libnss3 libatk-bridge2.0-0 \
       libdrm2 libxkbcommon0 libgbm1 libasound2 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
       libpango-1.0-0 libcairo2 libcups2 libx11-6 libatk1.0-0 \
    && rm -rf /var/lib/apt/lists/*
ENV PLAYWRIGHT_BROWSERS_PATH=/data/browsers
FROM production-deps AS full
COPY . .
EXPOSE 8859 8979
CMD ["sh", "scripts/container.sh"]
FROM base AS editor
COPY . .
EXPOSE 8859
CMD ["python", "studio.py", "--no-open", "--container", "--port", "8859", "--offline"]
