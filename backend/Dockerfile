FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY sql ./sql
RUN mkdir -p uploads/menu && chown -R node:node /app/uploads
ENV NODE_ENV=production
EXPOSE 4001
USER node
CMD ["node", "src/server.js"]
