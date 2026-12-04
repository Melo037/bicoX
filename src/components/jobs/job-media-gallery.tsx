"use client";

import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Film } from "lucide-react";
import type { JobMediaItem } from "@/lib/jobs";
import { cn } from "@/lib/utils";

interface JobMediaGalleryProps {
  media: JobMediaItem[];
  title: string;
}

export function JobMediaGallery({ media, title }: JobMediaGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (media.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-2xl border bg-muted text-muted-foreground">
        <Camera className="size-10 opacity-40" />
        <p className="text-sm">Sem mídias disponíveis</p>
      </div>
    );
  }

  const current = media[activeIndex] ?? media[0];
  const canNavigate = media.length > 1;

  function goPrev() {
    setActiveIndex((prev) => (prev === 0 ? media.length - 1 : prev - 1));
  }

  function goNext() {
    setActiveIndex((prev) => (prev === media.length - 1 ? 0 : prev + 1));
  }

  return (
    <div className="space-y-3">
      {/* Main Media Stage */}
      <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-2xl border bg-slate-950">
        {current.media_type === "IMAGE" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={`${title} — foto ${activeIndex + 1}`}
            className="size-full object-contain bg-slate-950"
          />
        ) : (
          <video
            key={current.id}
            src={current.url}
            controls
            playsInline
            className="size-full object-contain bg-black"
          />
        )}

        {canNavigate && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Mídia anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs hover:bg-black/80 transition-colors cursor-pointer"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Próxima mídia"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs hover:bg-black/80 transition-colors cursor-pointer"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          {activeIndex + 1} / {media.length}
        </div>
      </div>

      {/* Thumbnails */}
      {canNavigate && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {media.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "relative size-16 sm:size-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer bg-muted",
                idx === activeIndex
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent opacity-70 hover:opacity-100"
              )}
              aria-label={`Ver mídia ${idx + 1}`}
            >
              {item.media_type === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={`Miniatura ${idx + 1}`}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center bg-slate-900 text-white gap-1">
                  <Film className="size-5" />
                  <span className="text-[10px] font-semibold">Vídeo</span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
