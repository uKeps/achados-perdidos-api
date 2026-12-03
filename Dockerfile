FROM node:22-alpine

WORKDIR /app

# Instala só as dependências de produção (sem o prettier).
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY public ./public

USER node
EXPOSE 3000

# Na VPS as variáveis (DATABASE_URL, JWT_SECRET...) vêm do painel, não de um arquivo .env.
CMD ["node", "src/server.js"]
