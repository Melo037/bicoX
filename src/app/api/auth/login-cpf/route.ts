import { NextResponse, type NextRequest } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { isValidCpf, onlyDigits } from "@/lib/validators";
import type { Database } from "@/supabase/database.types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      cpf?: unknown;
      password?: unknown;
    } | null;

    if (
      !body ||
      typeof body.cpf !== "string" ||
      typeof body.password !== "string"
    ) {
      return NextResponse.json(
        { error: "Informe CPF e senha." },
        { status: 400 }
      );
    }

    const cleanCpf = onlyDigits(body.cpf);
    if (!isValidCpf(cleanCpf) || body.password.length < 8) {
      return NextResponse.json(
        { error: "CPF ou senha inválidos." },
        { status: 401 }
      );
    }

    const { url, isConfigured } = getSupabaseConfig();
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SECRET_KEY?.trim() ||
      "";

    const hasServiceKey =
      serviceRoleKey.length > 20 &&
      !serviceRoleKey.includes("COLE_SUA_CHAVE") &&
      !serviceRoleKey.includes("sua-chave");

    if (!isConfigured || !hasServiceKey) {
      return NextResponse.json(
        {
          error:
            "Login por CPF indisponível: configure SUPABASE_SERVICE_ROLE_KEY no arquivo .env.local e reinicie o servidor.",
        },
        { status: 500 }
      );
    }

    // Server-only admin client to resolve email from profile_private without exposing PII
    const adminClient = createAdminClient<Database>(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: privateRow, error: lookupError } = await adminClient
      .from("profile_private")
      .select("email")
      .eq("cpf", cleanCpf)
      .maybeSingle();

    if (lookupError || !privateRow?.email) {
      return NextResponse.json(
        { error: "CPF ou senha inválidos." },
        { status: 401 }
      );
    }

    // Authenticate via SSR server client so Supabase session cookies are set automatically
    const supabase = await createServerSupabase();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: privateRow.email,
      password: body.password,
    });

    if (signInError) {
      const msg = signInError.message.toLowerCase();
      if (
        msg.includes("email not confirmed") ||
        signInError.code === "email_not_confirmed"
      ) {
        return NextResponse.json(
          {
            error:
              "Confirme seu e-mail antes de fazer login. Verifique sua caixa de entrada e spam.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: "CPF ou senha inválidos." },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Erro ao processar login por CPF. Tente novamente." },
      { status: 500 }
    );
  }
}
