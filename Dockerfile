# CinemaBite web: builds the React app, then serves it with Caddy, which also does HTTPS
# (Let's Encrypt, automatic) and forwards /api to the backend. Built by the backend repo's
# deploy/docker-compose.prod.yml.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Same origin as the API (Caddy proxies /api), so no VITE_API_URL is needed.
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
