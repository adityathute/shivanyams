# File Location: shivanyams/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 67a4f9326d1660ef24c8649fe7bd75ee5136a132
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared patched Trixie base; remove global npm and Yarn only in standalone runtime; cache ownership retained. Scan and runtime verification pending. UI/SDK/custom/CSS: 0.

FROM node:24-trixie-slim AS base
RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build
WORKDIR /portal
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_PORTAL_API_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_AUTH_BASE_URL
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID
ARG NEXT_PUBLIC_ADSENSE_ENABLED=false
ARG NEXT_PUBLIC_ADSENSE_CMP_READY=false
ARG NEXT_PUBLIC_ADSENSE_SLOT_ID=
RUN test -n "$NEXT_PUBLIC_PORTAL_API_URL" && test -n "$NEXT_PUBLIC_SITE_URL" && test -n "$NEXT_PUBLIC_AUTH_BASE_URL" && npm run build

FROM base AS runtime
# The standalone server runs directly with Node; package managers are build-only.
RUN rm -rf /usr/local/lib/node_modules/npm /opt/yarn-v* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && node --version \
    && ! command -v npm \
    && ! command -v yarn
ENV NODE_ENV=production
WORKDIR /portal
COPY --from=build --chown=node:node /portal/.next/standalone ./
COPY --from=build /portal/.next/static ./.next/static
# Public assets must be readable by the non-root Next.js runtime.
COPY --from=build --chown=node:node /portal/public ./public
RUN find /portal/public -type d -exec chmod 755 {} + \
    && find /portal/public -type f -exec chmod 644 {} +
RUN mkdir -p /portal/.next/cache && chown node:node /portal/.next/cache
ENV HOSTNAME=0.0.0.0
USER node
EXPOSE 3000
CMD ["node","server.js"]
