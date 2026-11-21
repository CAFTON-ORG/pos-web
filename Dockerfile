# syntax=docker/dockerfile:1

# Base: Node LTS (same as pos-api) with Corepack, which installs the pnpm
# version pinned in package.json's "packageManager".
FROM node:24.22.3-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1 \
  COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app

# Every dependency, to build with.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Build the standalone server (next.config.ts: output "standalone").
# NEXT_PUBLIC_* values are inlined into the browser bundle here, so they must be
# present at build time. Render passes the service's env vars as build args, but
# only to ARGs declared below. Nothing secret belongs in a NEXT_PUBLIC_ variable.
FROM deps AS build
COPY . .
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
RUN pnpm build

# Runtime: the standalone server plus the static assets it serves. No pnpm, no
# full node_modules. API_ORIGIN is read at runtime, so it isn't set here.
FROM node:24.22.3-bookworm-slim AS runtime
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  HOSTNAME=0.0.0.0 \
  PORT=10000
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
# The host sets PORT (Render: 10000); server.js reads PORT and HOSTNAME.
EXPOSE 10000
CMD ["node", "server.js"]
