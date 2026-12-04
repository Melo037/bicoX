"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CheckCircle2,
  Film,
  Home,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  Search,
  Send,
  Star,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { compressJobImage } from "@/lib/image-compression";
import {
  formatCep,
  onlyDigits,
  UF_LIST,
} from "@/lib/validators";
import { formatJobDuration } from "@/lib/jobs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SavedUserAddress {
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
}

interface CreateJobFormProps {
  userId: string;
  savedAddress: SavedUserAddress;
}

interface PendingMedia {
  localId: string;
  mediaType: "IMAGE" | "VIDEO";
  file: File;
  previewUrl: string;
  sizeKb: number;
}

interface ViaCepResponse {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB (bucket limit)
const MAX_MEDIA_ITEMS = 10;

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getDefaultSchedule() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 2);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    start: toLocalDateTimeInputValue(start),
    end: toLocalDateTimeInputValue(end),
  };
}

export function CreateJobForm({ userId, savedAddress }: CreateJobFormProps) {
  const router = useRouter();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const mediaListRef = useRef<PendingMedia[]>([]);

  const defaults = getDefaultSchedule();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startAt, setStartAt] = useState(defaults.start);
  const [estimatedEndAt, setEstimatedEndAt] = useState(defaults.end);

  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState(savedAddress.city);
  const [state, setState] = useState(savedAddress.state);
  const [loadingCep, setLoadingCep] = useState(false);

  const [mediaItems, setMediaItems] = useState<PendingMedia[]>([]);
  const [processingMedia, setProcessingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mediaListRef.current = mediaItems;
  }, [mediaItems]);

  useEffect(() => {
    return () => {
      mediaListRef.current.forEach((item) =>
        URL.revokeObjectURL(item.previewUrl)
      );
    };
  }, []);

  const imageCount = mediaItems.filter((m) => m.mediaType === "IMAGE").length;
  const videoCount = mediaItems.filter((m) => m.mediaType === "VIDEO").length;

  const startIso = startAt ? new Date(startAt).toISOString() : "";
  const endIso = estimatedEndAt ? new Date(estimatedEndAt).toISOString() : "";
  const durationLabel =
    startIso && endIso ? formatJobDuration(startIso, endIso) : "";

  function applyQuickDuration(hours: number) {
    if (!startAt) return;
    const startDate = new Date(startAt);
    if (Number.isNaN(startDate.getTime())) return;
    const endDate = new Date(startDate.getTime() + hours * 60 * 60 * 1000);
    setEstimatedEndAt(toLocalDateTimeInputValue(endDate));
  }

  function fillWithSavedAddress() {
    setZipCode(formatCep(savedAddress.zipCode));
    setStreet(savedAddress.street);
    setNumber(savedAddress.number);
    setComplement(savedAddress.complement);
    setNeighborhood(savedAddress.neighborhood);
    setCity(savedAddress.city);
    setState(savedAddress.state);
    toast.success("Endereço preenchido com o seu cadastro.");
  }

  async function lookupViaCep(raw: string) {
    const clean = onlyDigits(raw);
    if (clean.length !== 8) return;
    setLoadingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = (await res.json()) as ViaCepResponse;
      if (data.erro) {
        toast.error("CEP não encontrado. Preencha os dados manualmente.");
        return;
      }
      if (data.logradouro) setStreet(data.logradouro);
      if (data.bairro) setNeighborhood(data.bairro);
      if (data.localidade) setCity(data.localidade);
      if (data.uf) setState(data.uf.toUpperCase());
    } catch {
      toast.error("Não foi possível consultar o ViaCEP agora.");
    } finally {
      setLoadingCep(false);
    }
  }

  async function handlePhotosSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remainingSlots = MAX_MEDIA_ITEMS - mediaItems.length;
    if (remainingSlots <= 0) {
      toast.error(`Limite máximo de ${MAX_MEDIA_ITEMS} mídias por anúncio.`);
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setProcessingMedia(true);
    const added: PendingMedia[] = [];

    try {
      for (const file of batch) {
        try {
          const compressed = await compressJobImage(file, {
            fileName: `foto-${Date.now()}`,
          });
          added.push({
            localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            mediaType: "IMAGE",
            file: compressed.file,
            previewUrl: compressed.previewUrl,
            sizeKb: compressed.compressedSizeKb,
          });
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : `Não foi possível processar ${file.name}.`
          );
        }
      }

      if (added.length > 0) {
        setMediaItems((prev) => [...prev, ...added]);
      }
    } finally {
      setProcessingMedia(false);
    }
  }

  function handleVideosSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remainingSlots = MAX_MEDIA_ITEMS - mediaItems.length;
    if (remainingSlots <= 0) {
      toast.error(`Limite máximo de ${MAX_MEDIA_ITEMS} mídias por anúncio.`);
      return;
    }

    const added: PendingMedia[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
        toast.error(
          `Formato não suportado (${file.name}). Envie vídeos MP4, WebM ou MOV.`
        );
        continue;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        toast.error(`O vídeo ${file.name} excede o limite de 50 MB.`);
        continue;
      }

      added.push({
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        mediaType: "VIDEO",
        file,
        previewUrl: URL.createObjectURL(file),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    }

    if (added.length > 0) {
      setMediaItems((prev) => [...prev, ...added]);
    }
  }

  function removeMedia(localId: string) {
    setMediaItems((prev) => {
      const target = prev.find((m) => m.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.localId !== localId);
    });
  }

  function setAsCover(localId: string) {
    setMediaItems((prev) => {
      const target = prev.find((m) => m.localId === localId);
      if (!target) return prev;
      return [target, ...prev.filter((m) => m.localId !== localId)];
    });
  }

  function validateForm(): string | null {
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 140) {
      return "O título deve ter entre 3 e 140 caracteres.";
    }

    if (description.trim().length < 10) {
      return "Descreva o serviço com pelo menos 10 caracteres para ajudar os prestadores.";
    }

    const startDate = new Date(startAt);
    const endDate = new Date(estimatedEndAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return "Informe datas e horários válidos para início e término estimado.";
    }
    if (endDate <= startDate) {
      return "O horário estimado de término deve ser posterior ao horário de início.";
    }

    if (onlyDigits(zipCode).length !== 8) {
      return "Informe um CEP válido com 8 dígitos.";
    }
    if (
      !street.trim() ||
      !number.trim() ||
      !neighborhood.trim() ||
      !city.trim() ||
      !state.trim()
    ) {
      return "Preencha todos os campos obrigatórios do endereço (rua, número, bairro, cidade e UF).";
    }

    if (imageCount < 2) {
      return "Envie pelo menos 2 fotos do serviço ou local para publicar o anúncio.";
    }

    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    setSubmitStatus("Criando rascunho do anúncio...");

    const supabase = createClient();
    let createdJobId: string | null = null;
    const uploadedPaths: string[] = [];

    try {
      // 1. Insert job as RASCUNHO
      const { data: createdJob, error: jobError } = await supabase
        .from("jobs")
        .insert({
          contractor_id: userId,
          title: title.trim(),
          description: description.trim(),
          start_at: new Date(startAt).toISOString(),
          estimated_end_at: new Date(estimatedEndAt).toISOString(),
          neighborhood: neighborhood.trim(),
          city: city.trim(),
          state: state.trim().toUpperCase(),
          status: "RASCUNHO",
        })
        .select("id")
        .single();

      if (jobError || !createdJob) {
        throw new Error(
          jobError?.message || "Não foi possível criar o anúncio."
        );
      }

      createdJobId = createdJob.id;

      // 2. Insert protected full address in job_addresses
      setSubmitStatus("Salvando endereço protegido...");
      const { error: addressError } = await supabase
        .from("job_addresses")
        .insert({
          job_id: createdJobId,
          zip_code: onlyDigits(zipCode),
          street: street.trim(),
          number: number.trim(),
          complement: complement.trim() || null,
        });

      if (addressError) {
        throw new Error(
          addressError.message || "Não foi possível salvar o endereço do serviço."
        );
      }

      // 3. Upload media files to job-media bucket and insert rows in job_media
      const mediaRows: {
        job_id: string;
        media_type: "IMAGE" | "VIDEO";
        storage_path: string;
        url: string;
        order_index: number;
      }[] = [];

      for (let i = 0; i < mediaItems.length; i++) {
        const item = mediaItems[i];
        setSubmitStatus(
          `Enviando mídia ${i + 1} de ${mediaItems.length}...`
        );

        const ext =
          item.file.name.split(".").pop()?.toLowerCase() ||
          (item.mediaType === "IMAGE" ? "webp" : "mp4");
        const storagePath = `${userId}/${createdJobId}/${String(i).padStart(2, "0")}-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("job-media")
          .upload(storagePath, item.file, {
            upsert: false,
            contentType: item.file.type,
            cacheControl: "3600",
          });

        if (uploadError) {
          throw new Error(
            uploadError.message ||
              `Erro ao enviar mídia ${i + 1}. Tente novamente.`
          );
        }

        uploadedPaths.push(storagePath);

        const {
          data: { publicUrl },
        } = supabase.storage.from("job-media").getPublicUrl(storagePath);

        mediaRows.push({
          job_id: createdJobId,
          media_type: item.mediaType,
          storage_path: storagePath,
          url: publicUrl,
          order_index: i,
        });
      }

      const { error: mediaInsertError } = await supabase
        .from("job_media")
        .insert(mediaRows);

      if (mediaInsertError) {
        throw new Error(
          mediaInsertError.message || "Erro ao vincular mídias ao anúncio."
        );
      }

      // 4. Publish atomically via publish_job RPC (validates avatar, address, >= 2 images)
      setSubmitStatus("Publicando anúncio no feed...");
      const { error: publishError } = await supabase.rpc("publish_job", {
        p_job_id: createdJobId,
      });

      if (publishError) {
        throw new Error(
          publishError.message || "Não foi possível publicar o anúncio."
        );
      }

      toast.success("Anúncio publicado com sucesso!");
      router.replace(`/servicos/${createdJobId}`);
      router.refresh();
    } catch (err) {
      // Clean up orphan draft and uploaded files if publishing failed mid-way
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("job-media").remove(uploadedPaths);
      }
      if (createdJobId) {
        await supabase
          .from("jobs")
          .delete()
          .eq("id", createdJobId)
          .eq("status", "RASCUNHO");
      }

      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao publicar o anúncio."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSubmitting(false);
      setSubmitStatus(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Anunciar serviço
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Descreva o que precisa ser feito, informe os horários e adicione pelo
          menos 2 fotos.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 1. Detalhes do Serviço */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">1. Sobre o serviço</CardTitle>
          <CardDescription>
            Seja direto no título e detalhe bem o trabalho na descrição.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="jobTitle">Título do anúncio *</Label>
              <span className="text-xs text-muted-foreground">
                {title.length}/140
              </span>
            </div>
            <Input
              id="jobTitle"
              maxLength={140}
              placeholder="Ex.: Montar guarda-roupa de 6 portas"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="jobDescription">Descrição detalhada *</Label>
            <Textarea
              id="jobDescription"
              rows={5}
              placeholder="Explique o que precisa ser feito, se há ferramentas no local, tamanho aproximado do serviço e qualquer detalhe importante..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
              required
            />
            <p className="text-xs text-muted-foreground">
              Mínimo de 10 caracteres. Quanto mais claro, melhores as propostas.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Data e Horários */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarClock className="size-4 text-primary" />
            2. Data e horários
          </CardTitle>
          <CardDescription>
            Informe quando o serviço começa e a previsão de término.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startAt">Início *</Label>
              <Input
                id="startAt"
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="estimatedEndAt">Término estimado *</Label>
              <Input
                id="estimatedEndAt"
                type="datetime-local"
                min={startAt || undefined}
                value={estimatedEndAt}
                onChange={(e) => setEstimatedEndAt(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground mr-1">
                Duração rápida:
              </span>
              {[1, 2, 3, 4, 6, 8].map((hours) => (
                <button
                  key={hours}
                  type="button"
                  onClick={() => applyQuickDuration(hours)}
                  disabled={submitting}
                  className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-semibold text-foreground hover:border-primary hover:bg-secondary hover:text-primary transition-colors cursor-pointer"
                >
                  +{hours}h
                </button>
              ))}
            </div>

            {durationLabel && (
              <Badge variant="secondary">Duração: {durationLabel}</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 3. Endereço do Serviço */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="size-4 text-primary" />
                3. Endereço do serviço
              </CardTitle>
              <CardDescription className="mt-1">
                Apenas bairro e cidade ficam visíveis no feed público.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fillWithSavedAddress}
              disabled={submitting}
            >
              <Home className="size-3.5" />
              Usar meu endereço
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl bg-secondary/70 px-3.5 py-2.5 text-xs text-secondary-foreground">
            <Lock className="size-3.5 shrink-0 mt-0.5 text-primary" />
            <span>
              Rua, número, complemento e CEP ficam protegidos e só são liberados
              para o prestador após a contratação confirmada.
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="jobCep">CEP *</Label>
              <div className="flex gap-2">
                <Input
                  id="jobCep"
                  inputMode="numeric"
                  placeholder="00000-000"
                  value={zipCode}
                  onChange={(e) => {
                    const formatted = formatCep(e.target.value);
                    setZipCode(formatted);
                    if (onlyDigits(formatted).length === 8) {
                      void lookupViaCep(formatted);
                    }
                  }}
                  disabled={submitting}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  onClick={() => void lookupViaCep(zipCode)}
                  disabled={
                    submitting || loadingCep || onlyDigits(zipCode).length !== 8
                  }
                  aria-label="Buscar CEP"
                >
                  {loadingCep ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Search className="size-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobState">UF *</Label>
              <Select
                value={state}
                onValueChange={setState}
                disabled={submitting}
              >
                <SelectTrigger id="jobState">
                  <SelectValue placeholder="UF" />
                </SelectTrigger>
                <SelectContent>
                  {UF_LIST.map((uf) => (
                    <SelectItem key={uf} value={uf}>
                      {uf}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="jobStreet">Rua / Logradouro *</Label>
              <Input
                id="jobStreet"
                placeholder="Nome da rua ou avenida"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobNumber">Número *</Label>
              <Input
                id="jobNumber"
                placeholder="Ex.: 245"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="jobComplement">Complemento (opcional)</Label>
              <Input
                id="jobComplement"
                placeholder="Apto, bloco, fundos..."
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobNeighborhood">Bairro *</Label>
              <Input
                id="jobNeighborhood"
                placeholder="Bairro do local"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="jobCity">Cidade *</Label>
            <Input
              id="jobCity"
              placeholder="Cidade do serviço"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={submitting}
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. Fotos e Vídeos */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">4. Fotos e vídeos</CardTitle>
              <CardDescription className="mt-1">
                Obrigatório enviar pelo menos 2 fotos. Vídeos são opcionais (até
                50 MB).
              </CardDescription>
            </div>

            <Badge variant={imageCount >= 2 ? "success" : "warning"}>
              {imageCount >= 2 ? (
                <>
                  <CheckCircle2 className="size-3" /> {imageCount} fotos
                </>
              ) : (
                `${imageCount}/2 fotos obrigatórias`
              )}
              {videoCount > 0 && ` • ${videoCount} vídeo${videoCount > 1 ? "s" : ""}`}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className="h-12 border-dashed"
              onClick={() => photoInputRef.current?.click()}
              disabled={
                submitting ||
                processingMedia ||
                mediaItems.length >= MAX_MEDIA_ITEMS
              }
            >
              {processingMedia ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Processando fotos...
                </>
              ) : (
                <>
                  <ImagePlus className="size-4 text-primary" />
                  Adicionar fotos (mín. 2)
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-12 border-dashed"
              onClick={() => videoInputRef.current?.click()}
              disabled={
                submitting ||
                processingMedia ||
                mediaItems.length >= MAX_MEDIA_ITEMS
              }
            >
              <Video className="size-4 text-primary" />
              Adicionar vídeo (opcional)
            </Button>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handlePhotosSelected}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={handleVideosSelected}
            />
          </div>

          {mediaItems.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {mediaItems.map((item, idx) => (
                <div
                  key={item.localId}
                  className="group relative aspect-square overflow-hidden rounded-xl border bg-muted"
                >
                  {item.mediaType === "IMAGE" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={`Prévia ${idx + 1}`}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="relative size-full bg-slate-900">
                      <video
                        src={item.previewUrl}
                        className="size-full object-cover"
                        muted
                        playsInline
                      />
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Film className="size-3" /> Vídeo
                      </span>
                    </div>
                  )}

                  {idx === 0 && item.mediaType === "IMAGE" && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-xs">
                      <Star className="size-3 fill-current" /> Capa
                    </span>
                  )}

                  <div className="absolute top-2 right-2 flex gap-1">
                    {idx > 0 && item.mediaType === "IMAGE" && (
                      <button
                        type="button"
                        onClick={() => setAsCover(item.localId)}
                        disabled={submitting}
                        title="Definir como capa"
                        className="flex size-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-primary transition-colors cursor-pointer"
                      >
                        <Star className="size-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(item.localId)}
                      disabled={submitting}
                      title="Remover mídia"
                      className="flex size-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-destructive transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={submitting || processingMedia}
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {submitStatus ?? "Publicando..."}
          </>
        ) : (
          <>
            <Send className="size-4" />
            Publicar anúncio
          </>
        )}
      </Button>
    </form>
  );
}
