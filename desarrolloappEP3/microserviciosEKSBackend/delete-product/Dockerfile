FROM node:18-alpine
WORKDIR /app
COPY package.json .
RUN npm install --production
COPY index.js .
EXPOSE 3004
ENV NODE_ENV=production
USER node
CMD ["node", "index.js"]
# 2026 - CleanMarket Fintech SpA (EFT ARY1102)
