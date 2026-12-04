import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Briefcase, Camera, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { JobCard } from "@/components/jobs/job-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function MeusServicosPage() {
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
    redirect("/login?next=/meus-servicos");
  }

  const [
    { data: profile },
    { data: privateProfile },
    { data: myOpenJobs },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("profile_private")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("job_feed_view")
      .select("*")
      .eq("contractor_id", user.id)
      .eq("status", "ABERTO")
      .order("start_at", { ascending: true }),
  ]);

  if (!profile || !privateProfile) {
    redirect("/completar-cadastro");
  }

  const openJobs = myOpenJobs ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Meus Serviços
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Acompanhe seus anúncios abertos, propostas, serviços em andamento e
            histórico.
          </p>
        </div>

        <Button asChild className="w-full sm:w-auto">
          <Link href="/anunciar">
            <PlusCircle className="size-4" />
            Novo anúncio
          </Link>
        </Button>
      </div>

      {!profile.avatar_url && (
        <Alert variant="warning">
          <Camera className="size-4" />
          <div className="flex-1 space-y-2">
            <AlertTitle>Complete sua foto de perfil</AlertTitle>
            <AlertDescription>
              Adicione uma foto no perfil para poder anunciar serviços ou enviar
              propostas.
            </AlertDescription>
            <Button size="sm" asChild>
              <Link href="/perfil">
                Ir para o perfil
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </Alert>
      )}

      <Tabs defaultValue="abertos">
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto gap-1">
          <TabsTrigger value="abertos">
            Anúncios ({openJobs.length})
          </TabsTrigger>
          <TabsTrigger value="propostas">Propostas</TabsTrigger>
          <TabsTrigger value="andamento">Em andamento</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="abertos">
          {openJobs.length > 0 ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 pt-1">
              {openJobs.map((job) => (
                <JobCard key={job.id} job={job} currentUserId={user.id} />
              ))}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardHeader className="items-center text-center py-10">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary mb-2">
                  <Briefcase className="size-5" />
                </div>
                <CardTitle className="text-base">
                  Você não tem anúncios abertos
                </CardTitle>
                <CardDescription className="max-w-sm">
                  Publique um serviço para começar a receber propostas de
                  prestadores na sua cidade.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pb-8">
                <Button size="sm" asChild>
                  <Link href="/anunciar">
                    <PlusCircle className="size-4" />
                    Anunciar serviço
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {(["propostas", "andamento", "historico"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <Card className="border-dashed">
              <CardHeader className="items-center text-center py-10">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary mb-2">
                  <Briefcase className="size-5" />
                </div>
                <CardTitle className="text-base">
                  Nenhum item por aqui ainda
                </CardTitle>
                <CardDescription className="max-w-sm">
                  Suas negociações, contratações ativas e histórico de serviços
                  finalizados aparecerão aqui.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pb-8">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/">Explorar Feed</Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
