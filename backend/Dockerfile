FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY migrations ./migrations

# תיקיית התמונות (ב-docker-compose היא נשמרת ב-volume)
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads
USER node

EXPOSE 8081
CMD ["node", "src/index.js"]
