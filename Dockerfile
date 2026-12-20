# Google Cloud Run (or any container host). Secrets come from the host's panel, never from this file.
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production LIVE=1
COPY package.json package-lock.json ./
# esbuild is needed at run time by scripts/pages.mjs, so the dev tools stay.
RUN npm ci --ignore-scripts --include=dev --no-audit --no-fund && npx esbuild --version
COPY . .
RUN npm run build && rm -rf artifacts test/artifacts
# Cloud Run sets PORT; the server reads it.
EXPOSE 8080
ENV PORT=8080
CMD ["node", "scripts/serve.mjs"]
