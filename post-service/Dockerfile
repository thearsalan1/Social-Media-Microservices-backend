# use the official node.js 12 image with alpine linux as base image
FROM node:18-alpine

WORKDIR /use/src/app

COPY package*.json ./

RUN npm ci --only=production

COPY . .

EXPOSE 3002

CMD [ "node", "src/server.js" ]