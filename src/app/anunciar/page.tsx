import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { CreateJobForm } from "@/components/jobs/create-job-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default async function AnunciarPage() {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-xl">
        <Alert variant="warning">
          <AlertTitle>Supabase não configurado</AlertTitle>
          <AlertDescription>
            Preencha suas chaves no <code>.env.local</code> para acessar esta
            tela.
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
    redirect("/login?next=/anunciar");
  }

  const [{ data: profile }, { data: privateProfile }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("profile_private")
      .select("zip_code, street, number, complement, neighborhood, city, state")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!profile || !privateProfile) {
    redirect("/completar-cadastro");
  }

  if (!profile.avatar_url) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Card>
          <CardHeader>
            <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 mb-2">
              <Camera className="size-6" />
            </div>
            <CardTitle>Adicione sua foto de perfil para anunciar</CardTitle>
            <CardDescription>
              Para segurança de contratantes e prestadores, é obrigatório ter
              uma foto pública no perfil antes de publicar um anúncio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full sm:w-auto">
              <Link href="/perfil">
                Cadastrar foto no perfil
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <CreateJobForm
      userId={user.id}
      savedAddress={{
        zipCode: privateProfile.zip_code,
        street: privateProfile.street,
        number: privateProfile.number,
        complement: privateProfile.complement ?? "",
        neighborhood: privateProfile.neighborhood,
        city: privateProfile.city,
        state: privateProfile.state,
      }}
    />
  );
}
