FROM node:24-bookworm-slim AS ui
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN VITE_API_URL=/api npm run build

FROM node:24-bookworm-slim
WORKDIR /app/server
COPY server/package*.json ./
COPY server/scripts ./scripts
RUN npm ci --omit=dev
COPY server/src ./src
COPY --from=ui /app/client/dist ../client/dist
ENV SERVE_CLIENT=true
USER node
EXPOSE 4000
CMD ["node","src/server.js"]
