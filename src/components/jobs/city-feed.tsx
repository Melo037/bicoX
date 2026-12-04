"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Compass, PlusCircle, Search, X } from "lucide-react";
import type { JobFeedRow } from "@/lib/jobs";
import { JobCard } from "@/components/jobs/job-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CityFeedProps {
  jobs: JobFeedRow[];
  city: string;
  state: string;
  currentUserId: string;
}

type FeedFilter = "all" | "others" | "mine";

export function CityFeed({
  jobs,
  city,
  state,
  currentUserId,
}: CityFeedProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FeedFilter>("all");

  const ownCount = useMemo(
    () => jobs.filter((j) => j.contractor_id === currentUserId).length,
    [jobs, currentUserId]
  );

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();

    return jobs.filter((job) => {
      if (filter === "mine" && job.contractor_id !== currentUserId) {
        return false;
      }
      if (filter === "others" && job.contractor_id === currentUserId) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        job.title ?? "",
        job.description ?? "",
        job.neighborhood ?? "",
        job.contractor_name ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [jobs, query, filter, currentUserId]);

  if (jobs.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center text-center py-14 px-6 gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Compass className="size-6" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-base font-bold">
              Nenhum serviço aberto em {city} — {state} agora
            </h2>
            <p className="text-sm text-muted-foreground">
              Assim que alguém publicar um bico na sua cidade, ele aparecerá
              aqui. Que tal publicar o primeiro serviço?
            </p>
          </div>
          <Button asChild className="mt-2">
            <Link href="/anunciar">
              <PlusCircle className="size-4" />
              Anunciar serviço
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Quick Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por serviço ou bairro..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {ownCount > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: "all", label: `Todos (${jobs.length})` },
                {
                  id: "others",
                  label: `Para atender (${jobs.length - ownCount})`,
                },
                { id: "mine", label: `Meus (${ownCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  filter === item.id
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-card border text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {filteredJobs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center text-center py-12 px-6 gap-2.5">
            <p className="text-sm font-semibold">
              Nenhum anúncio encontrado com esse filtro.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Limpar filtros
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
