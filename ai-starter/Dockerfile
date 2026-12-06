# AI starter: container image (Cloud & DevOps course, capstone)
FROM node:22-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4330
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
USER node
EXPOSE 4330
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4330/api/meta').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "scripts/start.js"]
