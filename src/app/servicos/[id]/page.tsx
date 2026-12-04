import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Camera,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  formatFullDateTime,
  formatJobDuration,
  formatJobStatusLabel,
  formatRelativeTime,
  parseJobMedia,
} from "@/lib/jobs";
import { formatCep, getInitials } from "@/lib/validators";
import { JobMediaGallery } from "@/components/jobs/job-media-gallery";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface ServicoDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ServicoDetailPage({
  params,
}: ServicoDetailPageProps) {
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

  const { id } = await params;

  const [
    { data: myProfile },
    { data: myPrivate },
    { data: job },
    { data: protectedAddress },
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
    supabase.from("job_feed_view").select("*").eq("id", id).maybeSingle(),
    // RLS ensures job_addresses is ONLY returned to contractor or contracted provider after CONTRATADO
    supabase
      .from("job_addresses")
      .select("zip_code, street, number, complement")
      .eq("job_id", id)
      .maybeSingle(),
  ]);

  if (!myProfile || !myPrivate) {
    redirect("/completar-cadastro");
  }

  if (!job || !job.id) {
    notFound();
  }

  const media = parseJobMedia(job.media);
  const isOwner = job.contractor_id === user.id;
  const hasAvatar = Boolean(myProfile.avatar_url);
  const durationLabel =
    job.start_at && job.estimated_end_at
      ? formatJobDuration(job.start_at, job.estimated_end_at)
      : "";
  const ratingCount = job.contractor_rating_count ?? 0;
  const ratingAvg = Number(job.contractor_rating_avg ?? 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Back link */}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Voltar para o Feed
          </Link>
        </Button>

        <Badge variant={job.status === "ABERTO" ? "success" : "secondary"}>
          {formatJobStatusLabel(job.status)}
        </Badge>
      </div>

      {/* Media Gallery */}
      <JobMediaGallery media={media} title={job.title ?? "Anúncio"} />

      {/* Title, Schedule & Description */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {isOwner && <Badge variant="secondary">Seu anúncio</Badge>}
            <span>
              Publicado {formatRelativeTime(job.published_at ?? job.created_at)}
            </span>
          </div>
          <CardTitle className="text-xl sm:text-2xl leading-tight">
            {job.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Schedule & Location Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3.5">
              <CalendarClock className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-foreground">Início previsto</p>
                <p className="text-muted-foreground">
                  {job.start_at ? formatFullDateTime(job.start_at) : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3.5">
              <Clock className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-foreground">
                  Término estimado{durationLabel ? ` (${durationLabel})` : ""}
                </p>
                <p className="text-muted-foreground">
                  {job.estimated_end_at
                    ? formatFullDateTime(job.estimated_end_at)
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Location (only Neighborhood + City publicly; full address only when authorized by RLS) */}
          <div className="rounded-xl border p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <MapPin className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {job.neighborhood} • {job.city} — {job.state}
                </p>
                {protectedAddress ? (
                  <p className="text-sm text-muted-foreground">
                    {protectedAddress.street}, {protectedAddress.number}
                    {protectedAddress.complement
                      ? ` — ${protectedAddress.complement}`
                      : ""}{" "}
                    • CEP {formatCep(protectedAddress.zip_code)}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Lock className="size-3.5 shrink-0" />
                    Endereço completo (rua, número, complemento e CEP) liberado
                    apenas após a contratação.
                  </p>
                )}
              </div>
            </div>

            {protectedAddress && isOwner && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 pl-7">
                <ShieldCheck className="size-3.5 text-primary shrink-0" />
                Visível apenas para você. Prestadores veem somente bairro e
                cidade até o pagamento ser confirmado.
              </p>
            )}
          </div>

          <Separator />

          {/* Full Description */}
          <div className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Descrição do serviço
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-foreground whitespace-pre-line">
              {job.description}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Contractor Card -> links to US08 Public Profile */}
      {job.contractor_id && (
        <Link
          href={`/perfil/${job.contractor_id}`}
          className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
        >
          <Card className="transition-colors hover:border-primary/40">
            <CardContent className="flex items-center justify-between gap-4 p-4 sm:p-5">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar className="size-12 border-2 border-secondary">
                  <AvatarImage
                    src={job.contractor_avatar_url ?? undefined}
                    alt={job.contractor_name ?? "Contratante"}
                  />
                  <AvatarFallback>
                    {getInitials(job.contractor_name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Anunciado por
                  </p>
                  <p className="text-base font-bold truncate group-hover:text-primary transition-colors">
                    {job.contractor_name}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <Star className="size-3.5 fill-amber-400 text-amber-500" />
                    <span className="font-semibold text-foreground">
                      {ratingCount > 0 ? ratingAvg.toFixed(1) : "Novo"}
                    </span>
                    {ratingCount > 0 && (
                      <span>
                        ({ratingCount}{" "}
                        {ratingCount === 1 ? "avaliação" : "avaliações"})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                Ver perfil
                <ChevronRight className="size-4" />
              </span>
            </CardContent>
          </Card>
        </Link>
      )}

      {/* Action Footer Card (ready for Module 4 proposals) */}
      {isOwner ? (
        <Card className="bg-secondary/40 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Este anúncio é seu</CardTitle>
            <CardDescription>
              Ele já está ativo no feed de {job.city}. Quando prestadores
              enviarem propostas, você poderá negociar e escolher quem contratar
              em Meus Serviços.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <Link href="/meus-servicos">Ir para Meus Serviços</Link>
            </Button>
          </CardContent>
        </Card>
      ) : !hasAvatar ? (
        <Alert variant="warning">
          <Camera className="size-5" />
          <div className="flex-1 space-y-2">
            <AlertTitle>Cadastre sua foto para enviar propostas</AlertTitle>
            <AlertDescription>
              Você precisa de uma foto de perfil pública antes de demonstrar
              interesse ou enviar propostas de valor.
            </AlertDescription>
            <Button size="sm" asChild className="mt-1">
              <Link href="/perfil">
                Adicionar foto no perfil
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </Alert>
      ) : (
        <Card className="border-primary/25 bg-card">
          <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
            <div className="space-y-1">
              <p className="font-bold text-base">Interessado neste serviço?</p>
              <p className="text-sm text-muted-foreground">
                O envio de propostas e negociação de valores será liberado na
                próxima etapa.
              </p>
            </div>
            <Button size="lg" disabled className="w-full sm:w-auto">
              Enviar proposta (em breve)
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
