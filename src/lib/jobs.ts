import type { Enums, Json, Tables } from "@/supabase/database.types";

export type JobStatus = Enums<"job_status">;
export type MediaType = Enums<"media_type">;

export interface JobMediaItem {
  id: string;
  media_type: MediaType;
  url: string;
  order_index: number;
}

export type JobFeedRow = Tables<"job_feed_view">;

const TZ = "America/Sao_Paulo";

export function parseJobMedia(raw: Json | null | undefined): JobMediaItem[] {
  if (!Array.isArray(raw)) return [];

  const result: JobMediaItem[] = [];
  raw.forEach((entry, idx) => {
    if (
      typeof entry === "object" &&
      entry !== null &&
      !Array.isArray(entry) &&
      typeof entry.url === "string" &&
      (entry.media_type === "IMAGE" || entry.media_type === "VIDEO")
    ) {
      result.push({
        id: typeof entry.id === "string" ? entry.id : `media-${idx}`,
        media_type: entry.media_type,
        url: entry.url,
        order_index:
          typeof entry.order_index === "number" ? entry.order_index : idx,
      });
    }
  });

  return result.sort((a, b) => a.order_index - b.order_index);
}

function getDateKeyInTz(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDayLabel(date: Date): string {
  const now = new Date();
  const todayKey = getDateKeyInTz(now);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowKey = getDateKeyInTz(tomorrow);
  const targetKey = getDateKeyInTz(date);

  if (targetKey === todayKey) return "Hoje";
  if (targetKey === tomorrowKey) return "Amanhã";

  const formatted = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1).replace(".", "");
}

function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatJobDateTimeRange(
  startAt: string,
  estimatedEndAt: string
): string {
  const start = new Date(startAt);
  const end = new Date(estimatedEndAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Horário a definir";
  }

  const sameDay = getDateKeyInTz(start) === getDateKeyInTz(end);
  if (sameDay) {
    return `${formatDayLabel(start)}, ${formatTime(start)} às ${formatTime(end)}`;
  }

  return `${formatDayLabel(start)} ${formatTime(start)} até ${formatDayLabel(end)} ${formatTime(end)}`;
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  const formatted = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatJobDuration(
  startAt: string,
  estimatedEndAt: string
): string {
  const startMs = new Date(startAt).getTime();
  const endMs = new Date(estimatedEndAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return "";
  }

  const totalMinutes = Math.round((endMs - startMs) / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}min`);
  return parts.join(" ");
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";

  const diffMin = Math.floor((Date.now() - ms) / 60_000);
  if (diffMin < 1) return "Agora";
  if (diffMin < 60) return `Há ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Há ${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Ontem";
  if (diffDays < 30) return `Há ${diffDays} dias`;

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(ms));
}

export function formatJobStatusLabel(status: JobStatus | null | undefined): string {
  switch (status) {
    case "ABERTO":
      return "Aberto";
    case "AGUARDANDO_PAGAMENTO":
      return "Aguardando pagamento";
    case "CONTRATADO":
      return "Contratado";
    case "FINALIZADO":
      return "Finalizado";
    case "CANCELADO":
      return "Cancelado";
    case "EM_DISPUTA":
      return "Em disputa";
    case "RASCUNHO":
      return "Rascunho";
    default:
      return "Indisponível";
  }
}
