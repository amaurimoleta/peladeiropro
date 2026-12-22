#!/usr/bin/env bash
# Aplica supabase/schema.sql num Postgres vazio e roda o teste de uso.
# Uso: DATABASE_URL=postgres://postgres@localhost:5432/postgres scripts/test-schema-restore.sh
set -euo pipefail
URL="${DATABASE_URL:?defina DATABASE_URL}"
DIR="$(cd "$(dirname "$0")/.." && pwd)"
psql "$URL" -v ON_ERROR_STOP=1 -q -c "drop database if exists restore_test" -c "create database restore_test"
DB="${URL%/*}/restore_test"
psql "$DB" -v ON_ERROR_STOP=1 -q -f "$DIR/supabase/tools/local_stubs.sql"
psql "$DB" -v ON_ERROR_STOP=1 -q -f "$DIR/supabase/schema.sql"
OUT=$(psql "$DB" -v ON_ERROR_STOP=1 -tA -f "$DIR/supabase/tools/smoke_test.sql" 2>&1)
echo "$OUT" | grep -E "perfil criado|slug gerado|atrasadas|outro usuario|teste gratis|bloqueio|vencida|segredo|stripe|fatura|grava de novo|falha mantem"
echo "$OUT" | grep -q "perfil criado: Admin Teste"
echo "$OUT" | grep -q "slug gerado: true"
echo "$OUT" | grep -q "atrasadas marcadas: 1"
echo "$OUT" | grep -q "outro usuario ve grupos: 0"
echo "$OUT" | grep -q "teste gratis criado: true"
echo "$OUT" | grep -q "bloqueio ok"
echo "$OUT" | grep -q "vencida pode ler: true"
echo "$OUT" | grep -q "segredo recusado ok"
echo "$OUT" | grep -q "stripe ativa: active"
echo "$OUT" | grep -q "fatura uma vez: true"
echo "$OUT" | grep -q "grava de novo: true"
echo "$OUT" | grep -q "falha mantem periodo: active true"
echo "Estrutura restaurada e testada."
