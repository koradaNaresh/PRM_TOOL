FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build -- --configuration=production,backend

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
ENV PORT=4000
ENV API_ORIGIN=http://api:3000
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --legacy-peer-deps
COPY --from=build /app/dist/prm ./dist/prm

EXPOSE 4000
CMD ["node", "dist/prm/server/server.mjs"]
