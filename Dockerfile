# Build Stage
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Runtime Stage
FROM node:20-slim
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./
COPY --from=builder /app/personality.txt ./
# 注意：config.json 和 .env 會透過 volume 掛載，這裡不需要 copy
CMD ["node", "dist/index.js"]