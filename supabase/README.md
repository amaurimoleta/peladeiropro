# Banco de dados

- **`schema.sql`**: retrato completo da estrutura de produção (tabelas, restrições, índices, RLS, políticas,
  funções, gatilhos, permissões e depósitos do Storage). É a referência para recriar o banco. Não contém dados.
- **`migrations/`**: mudanças aplicadas a partir de dez/2026, com as mesmas versões registradas em produção.
  As tabelas e regras anteriores foram criadas em parte fora do histórico de migrações; por isso a referência
  completa é o `schema.sql`, não a soma das migrações.
- **`functions/`**: funções de borda (`send-reminders`, `generate-monthly-report`).

## Atualizar o retrato

Depois de mudar a estrutura em produção, gere de novo o `schema.sql` com `select admin_tools.schema_snapshot();`
(no SQL Editor do Supabase) e salve a saída no arquivo.

## Testar a restauração

```bash
DATABASE_URL=postgres://postgres@localhost:5432/postgres scripts/test-schema-restore.sh
```

Aplica `tools/local_stubs.sql` (peças mínimas do Supabase), depois `schema.sql`, e roda `tools/smoke_test.sql`.
`tools/fingerprint.sql` gera uma impressão digital da estrutura para comparar dois bancos.

## Restaurar num projeto Supabase novo

1. Rodar `schema.sql` no SQL Editor (as extensões `uuid-ossp` e `pgcrypto` já existem no Supabase).
2. Recriar fora do SQL: segredo `peladeiro_cron_secret` no Vault, agendamentos do `pg_cron`
   (ver `migrations/20261217182711_agendamentos.sql`) e as funções de borda.
3. Importar os dados a partir do backup em CSV/JSON.
