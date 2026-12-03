# File Location: shivanyams/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2)
# Repository Commit: 0679dd39aab9b6dae3af3b1018988429f5dbe400
# Both repositories are read-only references.
# Cleanup Status: Cleanup Pending
# Cleanup Info: Registry-only dependency install; standalone build, public assets and nonroot runtime retained. Container build pending. UI/CSS: 0.

FROM node:24-bookworm-slim AS build
WORKDIR /portal
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_PORTAL_API_URL
ARG NEXT_PUBLIC_SITE_URL
RUN test -n "$NEXT_PUBLIC_PORTAL_API_URL" && test -n "$NEXT_PUBLIC_SITE_URL" && npm run build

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
