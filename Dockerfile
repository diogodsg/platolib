# Build: a ingestão roda AQUI, antes do vite, porque ela escreve as capas em
# web/public/covers/ e é o `vite build` que as copia para dist/. O banco gerado
# vira semente; em produção ele é copiado uma única vez para o volume, já que
# `bun run ingest` apaga e recria o arquivo — e é o mesmo arquivo que guarda
# destaques e notas.
FROM oven/bun:1-debian AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY web/package.json web/bun.lock ./web/
RUN cd web && bun install --frozen-lockfile

COPY . .

RUN mkdir -p data && bun run ingest && bun run ingest:ia
RUN cd web && bun run build

FROM oven/bun:1-debian
WORKDIR /app
ENV NODE_ENV=production \
    BIB_DB=/app/data/platao.db \
    PORT=5000

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/src ./src
COPY --from=build /app/web/dist ./web/dist
COPY --from=build /app/data/platao.db /app/seed/platao.db
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

EXPOSE 5000
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["bun", "run", "src/server/index.ts"]
