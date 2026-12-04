import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Camera,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import type { JobFeedRow } from "@/lib/jobs";
import { CityFeed } from "@/components/jobs/city-feed";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default async function HomePage() {
  const { isConfigured } = getSupabaseConfig();

  let user: { id: string; email?: string } | null = null;
  let profile: {
    full_name: string;
    avatar_url: string | null;
    city: string;
    state: string;
  } | null = null;
  let hasPrivateProfile = false;
  let dbReadError: string | null = null;
  let cityJobs: JobFeedRow[] = [];

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      user = data.user;

      if (user) {
        const [
          { data: profileData, error: profileError },
          { data: privateData, error: privateError },
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, avatar_url, city, state")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("profile_private")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

        if (profileError || privateError) {
          dbReadError =
            profileError?.message ||
            privateError?.message ||
            "Erro ao carregar dados do perfil.";
        } else {
          profile = profileData;
          hasPrivateProfile = Boolean(privateData);

          if (profileData && privateData) {
            const { data: jobsData, error: jobsError } = await supabase
              .from("job_feed_view")
              .select("*")
              .eq("status", "ABERTO")
              .ilike("city", profileData.city)
              .order("start_at", { ascending: true });

            if (jobsError) {
              dbReadError = jobsError.message;
            } else {
              cityJobs = jobsData ?? [];
            }
          }
        }
      }
    } catch {
      // Handled gracefully when credentials are not configured yet
    }
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-6 sm:p-10 text-white shadow-sm">
          <div className="relative z-10 space-y-4">
            <Badge className="bg-white/15 text-white border-white/20 backdrop-blur-xs">
              <Sparkles className="size-3.5" />
              Serviços rápidos na sua cidade
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Precisa resolver algo hoje ou quer fazer um bico rápido?
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 max-w-xl leading-relaxed">
              No <strong>bicoX</strong>, a mesma conta permite anunciar serviços
              ou atender oportunidades na sua cidade com negociação transparente
              e pagamento protegido.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                size="lg"
                className="bg-white text-emerald-700 hover:bg-emerald-50"
                asChild
              >
                <Link href="/cadastro">
                  Criar minha conta grátis
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                asChild
              >
                <Link href="/login">Já tenho conta (Entrar)</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary mb-2">
                <UserCheck className="size-5" />
              </div>
              <CardTitle className="text-base">Conta Unificada</CardTitle>
              <CardDescription>
                Atue como contratante e prestador no mesmo perfil, com foto
                verificada e avaliações reais.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary mb-2">
                <ShieldCheck className="size-5" />
              </div>
              <CardTitle className="text-base">Pagamento Protegido</CardTitle>
              <CardDescription>
                O valor fica reservado até a conclusão do serviço e o endereço
                completo só é liberado após a contratação.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary mb-2">
                <Wallet className="size-5" />
              </div>
              <CardTitle className="text-base">Receba via Pix</CardTitle>
              <CardDescription>
                Cadastre sua chave Pix no perfil para receber automaticamente
                pelos serviços finalizados.
              </CardDescription>
            </CardHeader>
          </Card>
        </section>
      </div>
    );
  }

  if (dbReadError) {
    return (
      <div className="mx-auto max-w-xl">
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar o feed</AlertTitle>
          <AlertDescription>{dbReadError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!hasPrivateProfile || !profile) {
    redirect("/completar-cadastro");
  }

  const firstName = profile.full_name.split(" ")[0];
  const hasAvatar = Boolean(profile.avatar_url);

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Olá, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
            <MapPin className="size-4 text-primary" />
            Serviços disponíveis em{" "}
            <strong className="text-foreground">
              {profile.city} — {profile.state}
            </strong>
          </p>
        </div>

        <Button asChild className="w-full sm:w-auto">
          <Link href="/anunciar">
            <PlusCircle className="size-4" />
            Anunciar serviço
          </Link>
        </Button>
      </div>

      {/* Mandatory profile photo prompt (only visible when avatar is missing) */}
      {!hasAvatar && (
        <Alert variant="warning">
          <Camera className="size-5" />
          <div className="flex-1 space-y-2">
            <AlertTitle>Adicione uma foto de perfil</AlertTitle>
            <AlertDescription>
              Para criar anúncios ou enviar propostas de serviço, cadastre uma
              foto pública no seu perfil.
            </AlertDescription>
            <Button size="sm" asChild className="mt-1">
              <Link href="/perfil">
                Adicionar foto agora
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      {/* City Feed */}
      <CityFeed
        jobs={cityJobs}
        city={profile.city}
        state={profile.state}
        currentUserId={user.id}
      />
    </div>
  );
}
