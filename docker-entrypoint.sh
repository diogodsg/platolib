#!/bin/sh
set -e

# /app/data é o volume persistente. Na primeira subida ele está vazio: copia a
# semente construída na imagem. Nas seguintes, preserva o que está lá — é onde
# vivem as anotações.
if [ ! -f "$BIB_DB" ]; then
  echo "--> primeira subida: copiando banco semente para $BIB_DB"
  mkdir -p "$(dirname "$BIB_DB")"
  cp /app/seed/platao.db "$BIB_DB"
fi

exec "$@"
