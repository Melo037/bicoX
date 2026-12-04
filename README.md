# bicoX

Plataforma Mobile-First de serviços rápidos onde o mesmo usuário atua como contratante e prestador na sua cidade, com negociação transparente, endereço protegido e pagamento seguro.

## Stack

- **Next.js (App Router) + TypeScript**
- **Tailwind CSS v4 + shadcn/ui**
- **Supabase** (Auth, PostgreSQL com RLS/LGPD, RPCs transacionais e Storage)

## Como rodar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha suas chaves do Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-ou-publishable
   SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role-ou-secret
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## Documentação do projeto

- [Arquitetura do Banco de Dados](./supabase/ARCHITECTURE.md)
- [Progresso do MVP (19 User Stories)](./PROGRESSO.md)
