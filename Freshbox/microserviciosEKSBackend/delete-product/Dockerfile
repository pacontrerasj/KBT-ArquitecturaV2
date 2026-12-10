<<<<<<< HEAD:Freshbox/microserviciosEKSBackend/delete-product/Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json .
RUN npm install --production
COPY index.js .
EXPOSE 3004
CMD ["node", "index.js"]
=======
FROM node:18-alpine
WORKDIR /app
COPY package.json .
RUN npm install --production
COPY index.js .
EXPOSE 3004
ENV NODE_ENV=production
CMD ["node", "index.js"]
# 2026 - CleanMarket Fintech SpA (EFT ARY1102)
>>>>>>> 4daa234 (Preparacion del EFT modificacion del proyecto):desarrolloappEP3/microserviciosEKSBackend/delete-product/Dockerfile
