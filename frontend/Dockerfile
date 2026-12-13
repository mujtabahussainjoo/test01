FROM node:20-alpine

WORKDIR /app

COPY package.json .
RUN npm install

COPY . .

RUN npm run build
RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["npm", "start"]
