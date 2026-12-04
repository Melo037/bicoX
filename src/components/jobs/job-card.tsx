import Link from "next/link";
import {
  CalendarClock,
  Camera,
  Film,
  MapPin,
  Star,
} from "lucide-react";
import {
  formatJobDateTimeRange,
  formatJobDuration,
  formatRelativeTime,
  parseJobMedia,
  type JobFeedRow,
} from "@/lib/jobs";
import { getInitials } from "@/lib/validators";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface JobCardProps {
  job: JobFeedRow;
  currentUserId?: string;
}

export function JobCard({ job, currentUserId }: JobCardProps) {
  const media = parseJobMedia(job.media);
  const coverImage = media.find((m) => m.media_type === "IMAGE");
  const photoCount = media.filter((m) => m.media_type === "IMAGE").length;
  const videoCount = media.filter((m) => m.media_type === "VIDEO").length;

  const isOwnJob = Boolean(currentUserId && job.contractor_id === currentUserId);
  const scheduleLabel =
    job.start_at && job.estimated_end_at
      ? formatJobDateTimeRange(job.start_at, job.estimated_end_at)
      : "Horário a definir";
  const durationLabel =
    job.start_at && job.estimated_end_at
      ? formatJobDuration(job.start_at, job.estimated_end_at)
      : "";
  const publishedAgo = formatRelativeTime(job.published_at ?? job.created_at);

  const ratingCount = job.contractor_rating_count ?? 0;
  const ratingAvg = Number(job.contractor_rating_avg ?? 0);

  return (
    <Link
      href={`/servicos/${job.id}`}
      className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
    >
      <Card className="h-full overflow-hidden transition-all duration-200 hover:border-primary/40 hover:shadow-md flex flex-col">
        {/* Cover Image */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          {coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverImage.url}
              alt={job.title ?? "Foto do serviço"}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Camera className="size-8 opacity-40" />
            </div>
          )}

          {/* Top badges */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            {isOwnJob ? (
              <Badge className="bg-primary/95 text-primary-foreground shadow-xs">
                Seu anúncio
              </Badge>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-1.5">
              {photoCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-xs px-2 py-0.5 text-[11px] font-semibold text-white">
                  <Camera className="size-3" />
                  {photoCount}
                </span>
              )}
              {videoCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-xs px-2 py-0.5 text-[11px] font-semibold text-white">
                  <Film className="size-3" />
                  {videoCount}
                </span>
              )}
            </div>
          </div>

          {durationLabel && (
            <span className="absolute bottom-2.5 right-2.5 rounded-full bg-card/95 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-bold text-foreground shadow-xs">
              {durationLabel}
            </span>
          )}
        </div>

        {/* Body */}
        <CardContent className="flex flex-1 flex-col justify-between gap-3.5 p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-primary font-semibold">
              <span className="inline-flex items-center gap-1.5 truncate">
                <CalendarClock className="size-3.5 shrink-0" />
                <span className="truncate">{scheduleLabel}</span>
              </span>
              {publishedAgo && (
                <span className="shrink-0 text-[11px] font-normal text-muted-foreground">
                  {publishedAgo}
                </span>
              )}
            </div>

            <h2 className="text-base font-bold leading-snug tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {job.title}
            </h2>

            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
              {job.description}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {job.neighborhood} • {job.city}
                {job.state ? ` - ${job.state}` : ""}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar className="size-7 border">
                  <AvatarImage
                    src={job.contractor_avatar_url ?? undefined}
                    alt={job.contractor_name ?? "Contratante"}
                  />
                  <AvatarFallback className="text-[10px]">
                    {getInitials(job.contractor_name)}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-xs font-semibold text-foreground">
                  {job.contractor_name}
                </span>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-500" />
                {ratingCount > 0 ? ratingAvg.toFixed(1) : "Novo"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
