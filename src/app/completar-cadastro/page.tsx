import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { RegisterForm } from "@/components/auth/register-form";

interface CompletarCadastroPageProps {
  searchParams: Promise<{ erro?: string }>;
}

export default async function CompletarCadastroPage({
  searchParams,
}: CompletarCadastroPageProps) {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingPrivate } = await supabase
    .from("profile_private")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingPrivate) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <div className="py-2 sm:py-6">
      <RegisterForm userEmail={user.email ?? ""} initialError={params.erro} />
    </div>
  );
}
