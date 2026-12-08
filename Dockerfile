# File Location: shivanyams/Dockerfile
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: 55cf7bc411eeeeaa52591797124884939a49082b
# Cleanup Status: Cleanup Pending
# Cleanup Info: Ensure Next.js cache directory writable by node; retain nonroot runtime and standalone ownership. Runtime verification pending. UI/SDK/custom/CSS: 0.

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
RUN mkdir -p /portal/.next/cache && chown node:node /portal/.next/cache
ENV HOSTNAME=0.0.0.0
USER node
EXPOSE 3000
CMD ["node","server.js"]
