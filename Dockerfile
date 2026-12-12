# Stage 1: Build both Vite entry points (Storefront + Admin) and bundle server.ts
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build && \
    npx esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=server.mjs

# Stage 2: Production runtime serving Storefront (:3000) and Local Admin (:3001)
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV ADMIN_PORT=3001
ENV ADMIN_HOST=127.0.0.1

COPY package*.json ./
RUN npm ci --omit=dev && mkdir -p /app/data

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.mjs ./server.mjs

EXPOSE 3000 3001

CMD ["node", "server.mjs"]
