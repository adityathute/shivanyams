# Build with --build-context sdk=/path/to/clean/pinned/shivanya-sdk
FROM node:24-bookworm-slim AS sdk-build
WORKDIR /sdk
COPY --from=sdk . .
RUN npm install --global pnpm@11.9.0 && pnpm install --frozen-lockfile && pnpm -r build
RUN mkdir /shivanya-sdk && for pkg in ai auth core i18n shell ui; do \
      (cd packages/$pkg && pnpm pack --pack-destination /shivanya-sdk) || exit 1; done

FROM node:24-bookworm-slim AS build
WORKDIR /portal
COPY --from=sdk-build /shivanya-sdk /shivanya-sdk
COPY package.json package-lock.json ./
COPY scripts/prepare-sdk-lock.mjs scripts/
RUN node scripts/prepare-sdk-lock.mjs && npm ci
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
