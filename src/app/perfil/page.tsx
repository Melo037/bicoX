import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface PerfilPageProps {
  searchParams: Promise<{ "bem-vindo"?: string }>;
}

export default async function PerfilPage({ searchParams }: PerfilPageProps) {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-xl">
        <Alert variant="warning">
          <AlertTitle>Supabase não configurado</AlertTitle>
          <AlertDescription>
            Preencha suas chaves no arquivo <code>.env.local</code> e reinicie o
            servidor para acessar seu perfil.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/perfil");
  }

  const [{ data: profile }, { data: privateProfile }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("profile_private")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!profile || !privateProfile) {
    redirect("/completar-cadastro");
  }

  const params = await searchParams;

  return (
    <ProfileEditor
      profile={profile}
      privateProfile={privateProfile}
      isWelcome={params["bem-vindo"] === "1"}
    />
  );
}
