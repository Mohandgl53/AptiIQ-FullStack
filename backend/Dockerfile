FROM node:22-alpine

# Prisma's query engine needs OpenSSL on Alpine.
RUN apk add --no-cache openssl

WORKDIR /app

# Install dependencies first for better layer caching.
COPY package*.json ./
RUN npm ci

# Copy source and generate the Prisma client before compiling.
COPY . .
RUN npx prisma generate
RUN npm run build

# Run as the unprivileged node user and give it a writable upload directory.
RUN mkdir -p /app/uploads && chown -R node:node /app
USER node

EXPOSE 3000

# Apply committed schema migrations before starting the API.
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
