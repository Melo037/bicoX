# bicoX — Arquitetura de Dados no Supabase

Estrutura de banco de dados aplicada no projeto Supabase **bicoX** (`jgokszlifvnlgbayuyfv`, PostgreSQL 17.12), cobrindo integralmente as 19 User Stories do MVP com foco em **segurança (RLS + LGPD)**, **integridade transacional** e **performance**.

---

## 1. Principais Melhorias Arquiteturais em Relação ao Rascunho do PDF

1. **Integração Nativa com Supabase Auth (`auth.users`)**
   - Em vez de uma tabela `public.users` com `password_hash`, a autenticação (senha mín. 8 chars, confirmação de e-mail US01, recuperação de senha US03) é 100% gerenciada pelo `auth.users`.
2. **Separação de PII (`profiles` vs `profile_private`) — LGPD & Zero Vazamento**
   - `public.profiles`: apenas dados públicos seguros (`full_name`, `avatar_url`, `bio`, `skills`, `city`, `state`, `rating_avg`, `rating_count`, `has_pix_key`).
   - `public.profile_private`: dados sensíveis (`cpf`, `birth_date`, `email`, `phone`, `pix_key`, endereço residencial) com RLS restrito exclusivamente ao próprio usuário (`user_id = auth.uid()`).
3. **Endereço Completo Protegido no Banco (`jobs` vs `job_addresses`) — US16**
   - Ocultar `street`, `number`, `complement` e `zip_code` apenas no frontend permitiria vazamento pela API REST. Com a tabela separada `public.job_addresses`, o **próprio PostgreSQL** só libera leitura ao contratante ou ao prestador contratado após o status atingir `CONTRATADO`.
4. **Fluxo Seguro de Publicação (`RASCUNHO` -> `ABERTO`) — US05**
   - O contratante cria o anúncio em `RASCUNHO`, grava `job_addresses`, faz upload das fotos (`>= 2` imagens) no bucket `job-media` + `job_media`, e chama `publish_job(job_id)` — o trigger bloqueia publicação sem foto de perfil, endereço completo ou mínimo de 2 fotos.
5. **Trava de Habitualidade / Antivínculo Anti-Concorrência — US09 & US10**
   - Implementada diretamente no Postgres (`private.check_habituality_limit`), cobrindo:
     - **Janela móvel de 7 dias**: bloqueia se houver `>= 3` serviços com o mesmo contratante em qualquer janela `[W .. W+6]` que contenha `service_date` (varrendo de `D-6` a `D+6`).
     - **Máximo de 2 dias consecutivos**: bloqueia se `D` formar sequência de 3 dias seguidos (`{D-2, D-1, D}`, `{D-1, D, D+1}` ou `{D, D+1, D+2}`).
     - **Proteção contra race condition**: `pg_advisory_xact_lock` por par `(contractor_id, provider_id)` na criação de contrato.
6. **Chaves UUIDv7 + Coluna Gerada + Índices Parciais**
   - Função `private.uuid_generate_v7()` (RFC 9562): IDs não enumeráveis e ordenados por tempo (sem fragmentação de índice B-tree).
   - `contracts.provider_net_amount`: coluna `GENERATED ALWAYS AS (total_amount - platform_fee) STORED`.
   - Índices parciais dedicados para o Feed por Cidade (`WHERE status = 'ABERTO'`), Trava de Habitualidade e Worker de Liberação 24h (`WHERE status = 'CONTRATADO' AND payment_status = 'RESERVADO'`).

---

## 2. Diagrama Entidade-Relacionamento (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (id)"
    PROFILES ||--|| PROFILE_PRIVATE : "1:1 PII (user_id)"
    PROFILES ||--o{ PAYMENT_METHODS : "possui cartões tokenizados"
    PROFILES ||--o{ JOBS : "anuncia (contractor_id)"
    JOBS ||--|| JOB_ADDRESSES : "1:1 endereço sensível"
    JOBS ||--o{ JOB_MEDIA : "possui >= 2 fotos"
    JOBS ||--o{ NEGOTIATIONS : "recebe propostas"
    PROFILES ||--o{ NEGOTIATIONS : "envia proposta (provider_id)"
    NEGOTIATIONS ||--o{ NEGOTIATION_OFFERS : "1..4 lances"
    JOBS ||--o{ CONTRACTS : "gera contrato (máx 1 ativo)"
    NEGOTIATIONS ||--o| CONTRACTS : "negociação vencedora"
    CONTRACTS ||--o{ MESSAGES : "chat pós-CONTRATADO"
    CONTRACTS ||--o{ REVIEWS : "até 2 avaliações pós-FINALIZADO"
    PROFILES ||--o{ NOTIFICATIONS : "sino in-app + e-mail"
```

---

## 3. Migrations Aplicadas no Projeto `bicoX`

| Versão | Nome | Responsabilidade |
| :--- | :--- | :--- |
| `20261203232625` | `init_schemas_enums_helpers` | Schema `private`, extensões (`unaccent`, `pg_trgm`), `uuid_generate_v7()`, `is_valid_cpf()`, `set_updated_at()`, 9 tipos `ENUM`. |
| `20261203233039` | `create_core_tables_and_indexes` | 12 tabelas, constraints de domínio, chaves estrangeiras e 26 índices otimizados (parciais, compostos e GIN). |
| `20261203233458` | `business_rules_triggers_rpcs` | Trava de Habitualidade, triggers de validação/notificação/reputação, 10 RPCs transacionais e 2 helpers `service_role`. |
| `20261203234038` | `rls_policies_storage_realtime` | RLS em 100% das tabelas, helpers anti-recursão, `job_feed_view` (`security_invoker`), buckets `avatars` e `job-media`, Realtime. |
| `20261203234203` | `harden_publish_job_invoker` | `publish_job` configurado como `SECURITY INVOKER`. |
| `grant_authenticated_table_privileges` | `grant_authenticated_table_privileges` | Concede privilégios mínimos (`SELECT`/`INSERT`/`UPDATE`/`DELETE`) ao papel `authenticated` nas 12 tabelas e na `job_feed_view` (mantendo 100% do RLS ativo). |

---

## 4. Guia de Uso das RPCs (Frontend com `@supabase/supabase-js`)

### Cadastro Unificado (US01)
Após `supabase.auth.signUp({ email, password })` e login:
```ts
await supabase.rpc('complete_user_registration', {
  p_full_name: 'Maria Silva',
  p_cpf: '52998224725',
  p_birth_date: '1992-04-15',
  p_gender: 'FEMININO',
  p_phone: '11988887777',
  p_zip_code: '01001000',
  p_street: 'Praça da Sé',
  p_number: '100',
  p_complement: 'Apto 12',
  p_neighborhood: 'Sé',
  p_city: 'São Paulo',
  p_state: 'SP',
});
```

### Publicar Anúncio (US05)
1. `INSERT` em `jobs` (`status: 'RASCUNHO'`)
2. `INSERT` em `job_addresses`
3. Upload de `>= 2` imagens no bucket `job-media` em `{userId}/{jobId}/...` e `INSERT` em `job_media`
4. `await supabase.rpc('publish_job', { p_job_id: jobId })`

### Feed por Cidade (US06 & US07)
```ts
const { data } = await supabase
  .from('job_feed_view')
  .select('*')
  .eq('status', 'ABERTO')
  .ilike('city', userCity)
  .order('start_at', { ascending: true });
```

### Negociação & Trava de Habitualidade (US09 & US10)
- **Pré-checagem de elegibilidade (UI)**: `supabase.rpc('check_job_eligibility', { p_job_id })`
- **Enviar proposta inicial (Rodada 1)**: `supabase.rpc('submit_initial_proposal', { p_job_id, p_amount })`
- **Enviar contraproposta (Rodadas 2–4)**: `supabase.rpc('submit_counter_offer', { p_negotiation_id, p_amount })`
- **Desistir**: `supabase.rpc('withdraw_negotiation', { p_negotiation_id })`
- **Aceitar acordo (revalida Trava + Pix)**: `supabase.rpc('accept_negotiation', { p_negotiation_id, p_payment_method: 'PIX' })`

### Execução, Finalização, Disputa e Cancelamento (US13 & US14)
- **Confirmar conclusão**: `supabase.rpc('confirm_contract_completion', { p_contract_id })`
- **Abrir disputa (pausa timeout 24h)**: `supabase.rpc('open_contract_dispute', { p_contract_id, p_reason })`
- **Cancelar antes do início**: `supabase.rpc('cancel_contract_before_start', { p_contract_id, p_reason })`

---

## 5. Edge Functions / Backend Recomendados (Próximos Passos)

Para manter segurança máxima (nunca expor chaves de gateway nem PII via `anon`), implemente estas 4 rotinas server-side usando `service_role`:

1. **Login por CPF (US02)** — Edge Function `login-with-cpf`: recebe `{ cpf, password }`, consulta o e-mail em `profile_private` via `service_role`, autentica no Supabase Auth e devolve a sessão sem nunca vazar o e-mail de terceiros.
2. **Webhook do Gateway de Pagamento (US12)** — Edge Function `payment-webhook`: valida a assinatura do gateway (Asaas / Mercado Pago) e chama `private.confirm_contract_payment(contract_id, gateway_tx_id)` (ou atualiza `payment_status = 'ESTORNADO'` em caso de estorno).
3. **Worker de Liberação Automática 24h (US13)** — `pg_cron` chamando Edge Function a cada 15 min: busca contratos via índice `idx_contracts_auto_release` (`status = 'CONTRATADO' AND payment_status = 'RESERVADO' AND auto_release_at <= now()`), dispara captura/repasse no gateway e chama `private.release_contract_payout(contract_id)`.
4. **Disparo de E-mails (US18)** — Database Webhook na tabela `public.notifications` (`INSERT`) chamando Edge Function de e-mail (Resend / Postmark) e atualizando `notifications.email_sent_at = now()`.
