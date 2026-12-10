FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci --include=dev

COPY src ./src

CMD ["npm", "start"]