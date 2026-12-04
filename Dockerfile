FROM node:20-bookworm-slim AS dependencies
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS builder
WORKDIR /app
COPY . .
ARG NEXT_PUBLIC_SITE_URL=https://phause.com
ARG NEXT_PUBLIC_PLANS_API_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_PLANS_API_URL=$NEXT_PUBLIC_PLANS_API_URL
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build?schema=public
ENV AUTH_SECRET=build-time-placeholder
RUN npx prisma generate
RUN npx next build

FROM node:20-bookworm-slim AS runner
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs
RUN mkdir -p /app/uploads && chown nextjs:nodejs /app/uploads
ENV UPLOAD_DIR=/app/uploads
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]

FROM dependencies AS migrator
WORKDIR /app
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./tsconfig.json
COPY src/features/cms/seed-defaults.ts ./src/features/cms/seed-defaults.ts
COPY src/features/cms/content-patches.ts ./src/features/cms/content-patches.ts
COPY src/infrastructure/database/prisma.ts ./src/infrastructure/database/prisma.ts
COPY src/features/docs/docs-types.ts ./src/features/docs/docs-types.ts
COPY src/features/docs/docs-content.ts ./src/features/docs/docs-content.ts
COPY src/features/docs/docs-seed.ts ./src/features/docs/docs-seed.ts
CMD ["sh", "-c", "npx prisma migrate deploy && npm run prisma:seed && npx tsx src/features/cms/content-patches.ts"]