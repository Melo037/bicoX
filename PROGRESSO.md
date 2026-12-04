# Progresso do MVP — bicoX (19 User Stories)

Acompanhamento de implementação com base no `SPEC_MVP.pdf` e na arquitetura do banco de dados em [`supabase/ARCHITECTURE.md`](./supabase/ARCHITECTURE.md).

---

## Resumo Geral

- **Concluídas:** 8 / 19 (42%)
- **Etapa atual:** Etapa 2 concluída — Módulos 2 e 3 (Anúncios, Feed por Cidade, Detalhes e Perfil Público)

---

## Módulo 1: Autenticação e Perfis

- [x] **US01 — Cadastro Unificado (2 etapas limpas)**
  - Etapa 1 (`/cadastro`): apenas e-mail e senha (mín. 8 dígitos) via `supabase.auth.signUp` exigindo confirmação de e-mail em `/auth/callback`.
  - Etapa 2 (`/completar-cadastro`): após confirmar e-mail ou no primeiro login sem registro em `profile_private`, coleta nome completo, CPF (validado), data de nascimento (`>= 18` anos), sexo, telefone e endereço com ViaCEP, chamando a RPC `complete_user_registration` e redirecionando direto ao Feed (`/`).
- [x] **US02 — Login (E-mail ou CPF)**
  - Autenticação unificada aceitando E-mail ou CPF + senha de 8+ dígitos.
  - Login por CPF seguro via Route Handler server-only `/api/auth/login-cpf` usando `SUPABASE_SERVICE_ROLE_KEY` para consultar o e-mail em `profile_private` e autenticar com cookies SSR (sem expor e-mail de terceiros).
- [x] **US03 — Recuperação de Senha**
  - Fluxo completo de solicitação por e-mail (`/esqueci-senha`), callback PKCE/OTP (`/auth/callback`) e definição de nova senha (`/redefinir-senha`).
- [x] **US04 — Perfil e Foto Obrigatória**
  - Edição de perfil público (`profiles`: foto, bio, tags de habilidades) e dados privados/Pix (`profile_private`: `pix_key`, `pix_key_type`, telefone e endereço), com sincronização automática de `profiles.has_pix_key` pelo banco.
  - Compressão client-side de foto antes do upload para o bucket `avatars` (`{userId}/avatar.webp`).
  - Indicador e bloqueio visual quando o usuário ainda não possui foto de perfil cadastrada.

---

## Módulo 2: Anúncios de Serviços (Contratante)

- [x] **US05 — Criar Anúncio de Bico**
  - Formulário completo em `/anunciar` com título, descrição, início/término estimado (com atalhos de duração), endereço completo com ViaCEP e atalho "Usar meu endereço", upload de 2+ fotos (comprimidas no navegador) e vídeos opcionais no bucket `job-media` + publicação atômica via RPC `publish_job`.

---

## Módulo 3: Descoberta e Feed (Prestador)

- [x] **US06 — Feed por Cidade**
  - Listagem na página inicial (`/`) dos anúncios ativos (`ABERTO`) da cidade do usuário via `job_feed_view`, com busca instantânea por serviço/bairro e filtros rápidos.
- [x] **US07 — Detalhes do Anúncio**
  - Tela `/servicos/[id]` com galeria interativa de fotos e vídeos, título, descrição, horários/duração, exibição pública apenas de bairro e cidade (endereço completo protegido por RLS), e card clicável do contratante com foto, nome e nota média.
- [x] **US08 — Visualizar Perfil do Prestador**
  - Tela `/perfil/[id]` consultando apenas `public.profiles` (100% LGPD), exibindo foto, cidade/UF, nota média, bio, tags de habilidades, anúncios ativos e avaliações recebidas.

---

## Módulo 4: Negociação e Contratação

- [ ] **US09 — Envio de Proposta Inicial**
  - Envio de proposta de valor (`R$`) com pré-checagem e validação da Trava de Habitualidade / Antivínculo (máx. 3 serviços em janela móvel de 7 dias e máx. 2 dias consecutivos com o mesmo contratante) via `check_job_eligibility` e `submit_initial_proposal`.
- [ ] **US10 — Rodadas de Contranegociação**
  - Até 2 lances por parte (máx. 4 rodadas), botão "Desistir" a partir da 1ª rodada e revalidação da Trava de Habitualidade ao aceitar (`submit_counter_offer`, `withdraw_negotiation`, `accept_negotiation`).

---

## Módulo 5: Pagamento, Custódia e Encerramento

- [ ] **US11 — Cadastro de Métodos de Pagamento e Recebimento**
  - Tokenização de cartão de crédito via gateway (sem salvar dados sensíveis) para contratantes e exigência de chave Pix cadastrada para prestadores *(cadastro de chave Pix já disponibilizado no perfil na Etapa 1)*.
- [ ] **US12 — Pagamento e Reserva de Valor**
  - Pagamento via Cartão de Crédito (pré-autorização) ou Pix (valor retido) e transição para `CONTRATADO` apenas via confirmação do webhook do gateway.
- [ ] **US13 — Confirmação Dupla e Liberação Automática (24h)**
  - Botão "Finalizar Serviço" (`confirm_contract_completion`) com captura/repasse duplo e worker de liberação automática após 24h do término estimado.
- [ ] **US14 — Cancelamento e Disputa**
  - Cancelamento antes do início com estorno (`cancel_contract_before_start`) e abertura de disputa pausando o timeout de 24h (`open_contract_dispute`).

---

## Módulo 6: Comunicação, Painel e Pós-Serviço

- [ ] **US15 — Chat Liberado**
  - Troca de mensagens em tempo real (Supabase Realtime) vinculada a contratos com status `CONTRATADO`.
- [ ] **US16 — Endereço Completo Liberado**
  - Exibição do endereço completo (`job_addresses`) ao prestador exclusivamente após o status `CONTRATADO`.
- [ ] **US17 — Painel "Meus Serviços"**
  - Área central com abas para anúncios abertos, propostas enviadas/recebidas, serviços contratados em andamento e histórico.
- [ ] **US18 — Notificações (In-App + E-mail)**
  - Alertas no sino in-app (Realtime na tabela `notifications`) e disparo de e-mails transacionais.
- [ ] **US19 — Avaliação Simples (1 a 5 Estrelas)**
  - Avaliação mútua pós-finalização na tabela `reviews` atualizando automaticamente `rating_avg` e `rating_count`.
