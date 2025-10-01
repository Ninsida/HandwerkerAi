# Multi-stage build for Handwerker AI

# Stage 1: Build the application
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src ./src/
COPY tsconfig.json ./

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Stage 2: Production image
FROM node:18-alpine AS production

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S handwerker -u 1001

# Copy built application
COPY --from=builder --chown=handwerker:nodejs /app/dist ./dist
COPY --from=builder --chown=handwerker:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=handwerker:nodejs /app/package*.json ./
COPY --from=builder --chown=handwerker:nodejs /app/prisma ./prisma

# Create uploads directory
RUN mkdir -p uploads && chown handwerker:nodejs uploads

# Switch to non-root user
USER handwerker

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start the application
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/app.js"]
