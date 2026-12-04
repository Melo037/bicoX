import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function isValidCpf(rawCpf: string): boolean {
  const cpf = rawCpf.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === Number(cpf[10]);
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  try {
    const { cpf, password } = await req.json();

    if (typeof cpf !== "string" || typeof password !== "string") {
      return jsonResponse({ error: "Informe CPF e senha." }, 400);
    }

    const cleanCpf = cpf.replace(/\D/g, "");
    if (!isValidCpf(cleanCpf) || password.length < 8) {
      return jsonResponse({ error: "CPF ou senha inválidos." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return jsonResponse(
        { error: "Configuração do servidor incompleta." },
        500
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: privateProfile, error: lookupError } = await adminClient
      .from("profile_private")
      .select("email")
      .eq("cpf", cleanCpf)
      .maybeSingle();

    if (lookupError || !privateProfile?.email) {
      return jsonResponse({ error: "CPF ou senha inválidos." }, 401);
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: authData, error: signInError } =
      await authClient.auth.signInWithPassword({
        email: privateProfile.email,
        password,
      });

    if (signInError || !authData.session) {
      const msg = (signInError?.message ?? "").toLowerCase();
      if (
        msg.includes("email not confirmed") ||
        signInError?.code === "email_not_confirmed"
      ) {
        return jsonResponse(
          {
            error:
              "Confirme seu e-mail antes de fazer login. Verifique sua caixa de entrada e spam.",
            code: "email_not_confirmed",
          },
          403
        );
      }

      return jsonResponse({ error: "CPF ou senha inválidos." }, 401);
    }

    return jsonResponse({
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
    });
  } catch {
    return jsonResponse({ error: "Requisição inválida." }, 400);
  }
});
