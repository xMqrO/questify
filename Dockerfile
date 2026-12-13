FROM node:22-slim
ARG CACHE_BUST=2
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
RUN echo "Cache bust: ${CACHE_BUST}" > /dev/null
COPY . .
# Persistent volume lives at /app/data (Railway). Seed it once from the bundled
# snapshot so linked accounts survive redeploys. -i tolerates stray CRLF.
CMD ["sh", "-c", "mkdir -p /app/data && if [ ! -f /app/data/tokens.db ]; then base64 -di /app/seed/tokens.db.b64 > /app/data/tokens.db && [ -s /app/data/tokens.db ] || rm -f /app/data/tokens.db; fi; exec node bot.js"]
