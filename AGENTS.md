<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## bicoX — Arquitetura de Banco de Dados e Regras Obrigatórias do Projeto

Todas as telas, Server Components, Route Handlers e Server Actions deste projeto **DEVEM** seguir exclusivamente a arquitetura aplicada no Supabase (`supabase/ARCHITECTURE.md` e `supabase/database.types.ts`). **Nunca** referencie a tabela `public.users` nem o bucket `media` do rascunho inicial do PDF.

### 1. Tabelas e Separação PII / LGPD
- **`auth.users`**: gerencia autenticação, senha (mín. 8 chars), confirmação de e-mail (US01) e recuperação de senha (US03).
- **`public.profiles`**: dados públicos do usuário (`id`, `full_name`, `avatar_url`, `bio`, `skills`, `city`, `state`, `rating_avg`, `rating_count`, `has_pix_key`).
  - `rating_avg`, `rating_count` e `has_pix_key` são **protegidos por trigger** — nunca tente atualizá-los diretamente pelo cliente; `has_pix_key`, `city` e `state` são sincronizados automaticamente a partir de `profile_private` via `private.trg_sync_profile_from_private`.
- **`public.profile_private`**: dados sensíveis PII (`user_id`, `email`, `cpf`, `birth_date`, `gender`, `phone`, `pix_key`, `pix_key_type`, `zip_code`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`). RLS restrito exclusivamente ao próprio usuário (`user_id = auth.uid()`).
- **`public.payment_methods`**: cartões tokenizados do contratante (`gateway_customer_id`, `gateway_card_token`, `brand`, `last4`, `is_default`). Nunca salvar dados sensíveis de cartão.
- **`public.jobs`**: dados públicos do anúncio (`contractor_id`, `title`, `description`, `start_at`, `estimated_end_at`, `neighborhood`, `city`, `state`, `status`, `published_at`).
- **`public.job_addresses`**: endereço sensível do anúncio (`job_id`, `zip_code`, `street`, `number`, `complement`). O RLS do Postgres libera leitura apenas ao contratante ou ao prestador contratado após `status IN ('CONTRATADO', 'FINALIZADO', 'EM_DISPUTA')` (US16).
- **`public.job_media`**: mídias do anúncio (`job_id`, `media_type` [`IMAGE` | `VIDEO`], `storage_path`, `url`, `order_index`). Mínimo 2 `IMAGE` para publicar.
- **`public.negotiations`** e **`public.negotiation_offers`**: negociação por prestador e histórico de 1 a 4 lances.
- **`public.contracts`**: contrato, custódia, `service_date`, `auto_release_at`, `provider_net_amount` (coluna gerada), confirmações duplas e disputa.
- **`public.messages`**: chat pós-contratação (somente contratos ativos).
- **`public.reviews`**: avaliações de 1 a 5 estrelas pós-`FINALIZADO` (atualiza `profiles.rating_avg` e `rating_count` via trigger).
- **`public.notifications`**: sino in-app + fila de e-mails (`email_sent_at`).

### 2. Views Obrigatórias
- **`public.job_feed_view`** (`security_invoker = true`): usar sempre para o Feed por Cidade (US06) e Detalhes públicos do Anúncio (US07), filtrando `.eq('status', 'ABERTO').ilike('city', userCity).order('start_at', { ascending: true })`.

### 3. Buckets do Supabase Storage
- **`avatars`**: fotos de perfil (US04) — caminho obrigatório `{userId}/avatar.<ext>` (`upsert: true`), com compressão no navegador antes do upload.
- **`job-media`**: fotos e vídeos de anúncios (US05) — caminho obrigatório `{userId}/{jobId}/<arquivo>`.

### 4. RPCs Transacionais Obrigatórias (sempre preferir RPC em vez de múltiplos writes manuais)
- **US01 — Completar Cadastro**: `supabase.rpc('complete_user_registration', { p_full_name, p_cpf, p_birth_date, p_gender, p_phone, p_zip_code, p_street, p_number, p_complement, p_neighborhood, p_city, p_state })`
- **US05 — Publicar Anúncio**: criar em `jobs` (`status: 'RASCUNHO'`), inserir `job_addresses`, enviar `>= 2` imagens no bucket `job-media` + `job_media`, e finalizar com `supabase.rpc('publish_job', { p_job_id })`
- **US09 — Pré-checagem Trava de Habitualidade**: `supabase.rpc('check_job_eligibility', { p_job_id })`
- **US09 — Proposta Inicial (Rodada 1)**: `supabase.rpc('submit_initial_proposal', { p_job_id, p_amount })`
- **US10 — Contraproposta (Rodadas 2–4)**: `supabase.rpc('submit_counter_offer', { p_negotiation_id, p_amount })`
- **US10 — Desistir**: `supabase.rpc('withdraw_negotiation', { p_negotiation_id })`
- **US10/US11 — Aceitar Acordo (revalida Trava + Pix)**: `supabase.rpc('accept_negotiation', { p_negotiation_id, p_payment_method })`
- **US13 — Confirmar Conclusão**: `supabase.rpc('confirm_contract_completion', { p_contract_id })`
- **US14 — Abrir Disputa (pausa timeout 24h)**: `supabase.rpc('open_contract_dispute', { p_contract_id, p_reason })`
- **US14 — Cancelar Antes do Início**: `supabase.rpc('cancel_contract_before_start', { p_contract_id, p_reason })`

### 5. Segurança e Autenticação
- Sempre importar a tipagem gerada de `@/supabase/database.types` nos clientes Supabase (`src/lib/supabase/client.ts` e `src/lib/supabase/server.ts`).
- Nunca expor `SUPABASE_SERVICE_ROLE_KEY` no frontend (uso restrito a Route Handlers / código server-only, como `/api/auth/login-cpf`).
- No `proxy.ts`, sempre validar sessão com `supabase.auth.getClaims()`; em Server Components e Route Handlers, validar com `supabase.auth.getUser()`.
- Fluxo de cadastro US01 em 2 etapas: `/cadastro` (apenas e-mail + senha) → confirmação de e-mail em `/auth/callback` → `/completar-cadastro` (se ainda não houver registro em `profile_private`) → Feed (`/`).
