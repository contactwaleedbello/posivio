# syntax=docker/dockerfile:1

# --- Build stage -------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build

# --- Website stage -----------------------------------------------------------
# The pages take their colours from project/ and count the listings in data/. A missing
# file stops the build.
FROM node:22-alpine AS website
WORKDIR /app/website
ENV NEXT_TELEMETRY_DISABLED=1
COPY website/package.json website/package-lock.json ./
RUN npm ci
COPY data /app/data
COPY project/design/system /app/project/design/system
COPY website ./
RUN npm run build

# --- Runtime stage -----------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app/server
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    OPPORTUNITIES_DATA_PATH=/app/data/opportunities.json \
    WEBSITE_PATH=/app/website/out

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/server/build ./build
COPY data /app/data
COPY --from=website /app/website/out /app/website/out

# Fly mounts its disk here, and the server writes as this user.
RUN mkdir /data && chown node:node /data

USER node
EXPOSE 3000
CMD ["node", "build/http.js"]
