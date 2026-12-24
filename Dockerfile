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
# The pages take their styles and words from project/ and count the listings in data/ and
# the tools in server/src/. A missing file stops the build.
FROM node:22-alpine AS website
WORKDIR /app/website
ENV NEXT_TELEMETRY_DISABLED=1
COPY website/package.json website/package-lock.json ./
RUN npm ci
COPY data /app/data
COPY project/product/experience.json /app/project/product/
COPY project/design/system/copy.json project/design/system/tokens.css project/design/system/components.css /app/project/design/system/
COPY server/src /app/server/src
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

USER node
EXPOSE 3000
CMD ["node", "build/http.js"]
