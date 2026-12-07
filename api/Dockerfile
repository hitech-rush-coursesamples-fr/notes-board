FROM node:26
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV GREETING="Tableau de notes en ligne"
EXPOSE 3000
CMD ["node", "server.js"]
