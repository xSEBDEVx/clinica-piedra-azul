# syntax=docker/dockerfile:1.7
# ---------------------------------------------------------------------------
# Frontend Angular 21 + gateway nginx.
# La imagen sirve la SPA y proxya /api y /auth al backend y Keycloak, de modo
# que el navegador ve un unico origen (sin CORS).
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build -- --configuration production

FROM nginx:1.27-alpine AS runtime

# Valores por defecto para docker compose; Render los sobreescribe.
ENV PORT=8080 \
    BACKEND_SCHEME=http \
    BACKEND_HOST=api \
    BACKEND_PORT=8080 \
    KEYCLOAK_SCHEME=http \
    KEYCLOAK_HOST=keycloak \
    KEYCLOAK_PORT=8080 \
    NGINX_ENVSUBST_FILTER="^(PORT|BACKEND_SCHEME|BACKEND_HOST|BACKEND_PORT|KEYCLOAK_SCHEME|KEYCLOAK_HOST|KEYCLOAK_PORT)$"

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/clinica-piedra-azul/browser /usr/share/nginx/html

EXPOSE 8080