# File Location: shivanyams/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 242c8dc67ae4fe9bee727b883d9a0100b808eed7
# Cleanup Status: Cleanup Pending
# Cleanup Info: Explicit Auth and Portal public build URLs; existing npm registry standalone build retained. Runtime validation pending. UI/CSS: 0.

FROM node:24-bookworm-slim AS build
WORKDIR /portal
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_PORTAL_API_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_AUTH_BASE_URL
RUN test -n "$NEXT_PUBLIC_PORTAL_API_URL" && test -n "$NEXT_PUBLIC_SITE_URL" && test -n "$NEXT_PUBLIC_AUTH_BASE_URL" && npm run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /portal
COPY --from=build --chown=node:node /portal/.next/standalone ./
COPY --from=build /portal/.next/static ./.next/static
COPY --from=build /portal/public ./public
ENV HOSTNAME=0.0.0.0
USER node
EXPOSE 3000
CMD ["node","server.js"]
