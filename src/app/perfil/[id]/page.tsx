import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Edit3,
  MapPin,
  Star,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { formatRelativeTime } from "@/lib/jobs";
import { getInitials } from "@/lib/validators";
import { JobCard } from "@/components/jobs/job-card";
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

interface PublicProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function PublicProfilePage({
  params,
}: PublicProfilePageProps) {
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
    { data: publicProfile },
    { data: openJobs },
    { data: receivedReviews },
  ] = await Promise.all([
    // LGPD: query ONLY public.profiles — never profile_private
    supabase
      .from("profiles")
      .select(
        "id, full_name, avatar_url, bio, skills, city, state, rating_avg, rating_count, created_at"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("job_feed_view")
      .select("*")
      .eq("contractor_id", id)
      .eq("status", "ABERTO")
      .order("start_at", { ascending: true })
      .limit(6),
    supabase
      .from("reviews")
      .select(
        "id, stars, created_at, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)"
      )
      .eq("reviewed_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!publicProfile) {
    notFound();
  }

  const isOwnProfile = publicProfile.id === user.id;
  const ratingAvg = Number(publicProfile.rating_avg ?? 0);
  const ratingCount = publicProfile.rating_count ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Voltar
          </Link>
        </Button>

        {isOwnProfile && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/perfil">
              <Edit3 className="size-3.5" />
              Editar meu perfil
            </Link>
          </Button>
        )}
      </div>

      {/* Public Profile Hero */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <Avatar className="size-24 sm:size-28 border-4 border-secondary shadow-xs">
              <AvatarImage
                src={publicProfile.avatar_url ?? undefined}
                alt={publicProfile.full_name}
              />
              <AvatarFallback className="text-2xl font-bold">
                {getInitials(publicProfile.full_name)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center sm:text-left space-y-2.5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {publicProfile.full_name}
                </h1>
                <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                  <MapPin className="size-4 text-primary" />
                  {publicProfile.city} — {publicProfile.state}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Badge variant="outline" className="py-1 px-3 text-xs">
                  <Star className="size-3.5 fill-amber-400 text-amber-500" />
                  <span className="font-bold">
                    {ratingCount > 0 ? ratingAvg.toFixed(1) : "Sem notas"}
                  </span>
                  {ratingCount > 0 && (
                    <span className="text-muted-foreground">
                      ({ratingCount}{" "}
                      {ratingCount === 1 ? "avaliação" : "avaliações"})
                    </span>
                  )}
                </Badge>

                <Badge variant="secondary" className="py-1 px-3 text-xs">
                  Membro desde{" "}
                  {new Intl.DateTimeFormat("pt-BR", {
                    month: "short",
                    year: "numeric",
                  }).format(new Date(publicProfile.created_at))}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bio */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <UserIcon className="size-4 text-primary" />
            Sobre
          </CardTitle>
        </CardHeader>
        <CardContent>
          {publicProfile.bio ? (
            <p className="text-sm sm:text-base leading-relaxed text-foreground whitespace-pre-line">
              {publicProfile.bio}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Este usuário ainda não adicionou uma descrição no perfil.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Skills */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Wrench className="size-4 text-primary" />
            Habilidades
          </CardTitle>
          <CardDescription>
            Áreas de atuação cadastradas para serviços rápidos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {publicProfile.skills && publicProfile.skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {publicProfile.skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="px-3 py-1 text-xs font-semibold"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Nenhuma habilidade informada ainda.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Active Open Jobs by this user */}
      {openJobs && openJobs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">
            Anúncios ativos ({openJobs.length})
          </h2>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            {openJobs.map((job) => (
              <JobCard key={job.id} job={job} currentUserId={user.id} />
            ))}
          </div>
        </section>
      )}

      {/* Received Reviews */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Star className="size-4 text-amber-500 fill-amber-400" />
            Avaliações recebidas ({ratingCount})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {receivedReviews && receivedReviews.length > 0 ? (
            <div className="divide-y">
              {receivedReviews.map((review) => {
                const reviewer = Array.isArray(review.reviewer)
                  ? review.reviewer[0]
                  : review.reviewer;

                return (
                  <div
                    key={review.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="size-9 border">
                        <AvatarImage
                          src={reviewer?.avatar_url ?? undefined}
                          alt={reviewer?.full_name ?? "Usuário"}
                        />
                        <AvatarFallback className="text-xs">
                          {getInitials(reviewer?.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {reviewer?.full_name ?? "Usuário bicoX"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatRelativeTime(review.created_at)}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      aria-label={`${review.stars} de 5 estrelas`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`size-4 ${
                            star <= review.stars
                              ? "fill-amber-400 text-amber-500"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Ainda não há avaliações recebidas.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
