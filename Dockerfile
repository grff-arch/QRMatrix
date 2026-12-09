FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json nest-cli.json knexfile.ts ./
COPY src ./src
COPY views ./views
COPY migrations ./migrations
RUN npm run build
EXPOSE 8080
CMD ["node", "dist/src/main.js"]
