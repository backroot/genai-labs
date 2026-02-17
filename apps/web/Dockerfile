FROM node:22-alpine
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --filter @app/web... --filter @app/shared...
COPY . .
RUN pnpm --filter @app/shared build && pnpm --filter @app/web build
EXPOSE 5173
CMD ["pnpm", "--filter", "@app/web", "dev"]
