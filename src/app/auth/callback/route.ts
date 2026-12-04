import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";

function sanitizeNext(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNext(searchParams.get("next"));

  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return NextResponse.redirect(`${origin}/login?erro=config`);
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${origin}/login?erro=${encodeURIComponent(
          "Link inválido ou expirado. Solicite um novo link."
        )}`
      );
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) {
      return NextResponse.redirect(
        `${origin}/login?erro=${encodeURIComponent(
          "Link inválido ou expirado. Solicite um novo link."
        )}`
      );
    }
  } else {
    return NextResponse.redirect(`${origin}/login`);
  }

  // Password recovery redirects straight to the reset password screen
  if (type === "recovery" || next === "/redefinir-senha") {
    return NextResponse.redirect(`${origin}/redefinir-senha`);
  }

  // Check if the user already has a complete registration in profile_private
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: privateProfile } = await supabase
      .from("profile_private")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!privateProfile) {
      return NextResponse.redirect(`${origin}/completar-cadastro`);
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
