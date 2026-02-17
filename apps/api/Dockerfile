FROM node:22-alpine
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --filter @app/api... --filter @app/shared...
COPY . .
RUN pnpm --filter @app/shared build && pnpm --filter @app/api build
EXPOSE 8787
CMD ["pnpm", "--filter", "@app/api", "dev"]
