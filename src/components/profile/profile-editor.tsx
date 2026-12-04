"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { compressAvatarImage } from "@/lib/image-compression";
import {
  formatCep,
  formatCpf,
  formatPhone,
  getInitials,
  onlyDigits,
  PIX_KEY_TYPE_OPTIONS,
  SUGGESTED_SKILLS,
  UF_LIST,
  validatePixKey,
  type PixKeyType,
} from "@/lib/validators";
import type { Tables } from "@/supabase/database.types";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface ProfileEditorProps {
  profile: Tables<"profiles">;
  privateProfile: Tables<"profile_private">;
  isWelcome?: boolean;
}

interface ViaCepResponse {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

export function ProfileEditor({
  profile,
  privateProfile,
  isWelcome = false,
}: ProfileEditorProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Public profile state
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [skills, setSkills] = useState<string[]>(profile.skills ?? []);
  const [skillInput, setSkillInput] = useState("");
  const [savingPublic, setSavingPublic] = useState(false);

  // Pix state
  const [pixKeyType, setPixKeyType] = useState<PixKeyType | "">(
    privateProfile.pix_key_type ?? ""
  );
  const [pixKey, setPixKey] = useState(privateProfile.pix_key ?? "");
  const [hasPixKey, setHasPixKey] = useState(profile.has_pix_key);
  const [savingPix, setSavingPix] = useState(false);

  // Private contact & address state
  const [phone, setPhone] = useState(formatPhone(privateProfile.phone));
  const [zipCode, setZipCode] = useState(formatCep(privateProfile.zip_code));
  const [street, setStreet] = useState(privateProfile.street);
  const [number, setNumber] = useState(privateProfile.number);
  const [complement, setComplement] = useState(privateProfile.complement ?? "");
  const [neighborhood, setNeighborhood] = useState(privateProfile.neighborhood);
  const [city, setCity] = useState(privateProfile.city);
  const [state, setState] = useState(privateProfile.state);
  const [loadingCep, setLoadingCep] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const missingAvatar = !avatarUrl;

  async function handleAvatarFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = e.target.files?.[0];
    // Reset input so user can re-select the same file if needed
    e.target.value = "";
    if (!selectedFile) return;

    setUploadingAvatar(true);
    let previewUrlToRevoke: string | null = null;
    try {
      const compressed = await compressAvatarImage(selectedFile, {
        maxDimension: 720,
        quality: 0.82,
        fileName: "avatar",
      });
      previewUrlToRevoke = compressed.previewUrl;

      const ext = compressed.file.type === "image/webp" ? "webp" : "jpg";
      const storagePath = `${profile.id}/avatar.${ext}`;

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(storagePath, compressed.file, {
          upsert: true,
          contentType: compressed.file.type,
          cacheControl: "3600",
        });

      if (uploadError) {
        toast.error(
          uploadError.message || "Erro ao enviar a foto de perfil."
        );
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(storagePath);

      const cacheBustedUrl = `${publicUrl}?v=${Date.now()}`;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: cacheBustedUrl })
        .eq("id", profile.id);

      if (updateError) {
        toast.error("Foto enviada, mas não foi possível atualizar o perfil.");
        return;
      }

      setAvatarUrl(cacheBustedUrl);
      toast.success(
        `Foto de perfil atualizada! (${compressed.originalSizeKb} KB → ${compressed.compressedSizeKb} KB)`
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível processar a imagem."
      );
    } finally {
      if (previewUrlToRevoke) URL.revokeObjectURL(previewUrlToRevoke);
      setUploadingAvatar(false);
    }
  }

  function addSkill(rawSkill: string) {
    const cleaned = rawSkill.trim().replace(/\s+/g, " ");
    if (!cleaned) return;
    if (cleaned.length > 32) {
      toast.error("Cada habilidade pode ter no máximo 32 caracteres.");
      return;
    }
    if (skills.length >= 15) {
      toast.error("Você pode adicionar até 15 habilidades.");
      return;
    }
    const alreadyExists = skills.some(
      (s) => s.toLowerCase() === cleaned.toLowerCase()
    );
    if (alreadyExists) {
      setSkillInput("");
      return;
    }
    setSkills((prev) => [...prev, cleaned]);
    setSkillInput("");
  }

  function removeSkill(skillToRemove: string) {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  }

  async function handleSavePublicProfile(e: React.FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      toast.error("Informe seu nome completo.");
      return;
    }

    setSavingPublic(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          bio: bio.trim() || null,
          skills,
        })
        .eq("id", profile.id);

      if (error) {
        toast.error(error.message || "Erro ao salvar perfil público.");
        return;
      }

      toast.success("Perfil público atualizado!");
      router.refresh();
    } finally {
      setSavingPublic(false);
    }
  }

  async function handleSavePix(e: React.FormEvent) {
    e.preventDefault();
    if (!pixKeyType) {
      toast.error("Selecione o tipo da sua chave Pix.");
      return;
    }

    const validation = validatePixKey(pixKey, pixKeyType);
    if (!validation.valid) {
      toast.error(validation.message ?? "Chave Pix inválida.");
      return;
    }

    setSavingPix(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profile_private")
        .update({
          pix_key_type: pixKeyType,
          pix_key: validation.normalized,
        })
        .eq("user_id", profile.id);

      if (error) {
        toast.error(error.message || "Não foi possível salvar a chave Pix.");
        return;
      }

      const { data: syncedProfile } = await supabase
        .from("profiles")
        .select("has_pix_key")
        .eq("id", profile.id)
        .maybeSingle();

      setPixKey(validation.normalized);
      setHasPixKey(syncedProfile?.has_pix_key ?? true);
      toast.success("Chave Pix salva com sucesso!");
      router.refresh();
    } finally {
      setSavingPix(false);
    }
  }

  async function handleClearPix() {
    setSavingPix(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profile_private")
        .update({
          pix_key_type: null,
          pix_key: null,
        })
        .eq("user_id", profile.id);

      if (error) {
        toast.error("Não foi possível remover a chave Pix.");
        return;
      }

      const { data: syncedProfile } = await supabase
        .from("profiles")
        .select("has_pix_key")
        .eq("id", profile.id)
        .maybeSingle();

      setPixKeyType("");
      setPixKey("");
      setHasPixKey(syncedProfile?.has_pix_key ?? false);
      toast.success("Chave Pix removida.");
      router.refresh();
    } finally {
      setSavingPix(false);
    }
  }

  async function lookupCep(raw: string) {
    const clean = onlyDigits(raw);
    if (clean.length !== 8) return;
    setLoadingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = (await res.json()) as ViaCepResponse;
      if (data.erro) {
        toast.error("CEP não encontrado.");
        return;
      }
      if (data.logradouro) setStreet(data.logradouro);
      if (data.bairro) setNeighborhood(data.bairro);
      if (data.localidade) setCity(data.localidade);
      if (data.uf) setState(data.uf.toUpperCase());
    } catch {
      toast.error("Não foi possível consultar o ViaCEP.");
    } finally {
      setLoadingCep(false);
    }
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    const cleanPhone = onlyDigits(phone);
    const cleanCep = onlyDigits(zipCode);

    if (cleanPhone.length < 10 || cleanPhone.length > 11) {
      toast.error("Informe um telefone com DDD válido.");
      return;
    }
    if (cleanCep.length !== 8) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return;
    }
    if (!street.trim() || !number.trim() || !neighborhood.trim() || !city.trim() || !state.trim()) {
      toast.error("Preencha todos os campos obrigatórios do endereço.");
      return;
    }

    setSavingAddress(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profile_private")
        .update({
          phone: cleanPhone,
          zip_code: cleanCep,
          street: street.trim(),
          number: number.trim(),
          complement: complement.trim() || null,
          neighborhood: neighborhood.trim(),
          city: city.trim(),
          state: state.trim().toUpperCase(),
        })
        .eq("user_id", profile.id);

      if (error) {
        toast.error(error.message || "Erro ao atualizar endereço.");
        return;
      }

      toast.success("Telefone e endereço atualizados!");
      router.refresh();
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success("Você saiu da sua conta.");
    router.push("/login");
    router.refresh();
  }

  const currentPixMeta = PIX_KEY_TYPE_OPTIONS.find(
    (opt) => opt.value === pixKeyType
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Welcome Banner after Email Confirmation */}
      {isWelcome && (
        <Alert variant="success">
          <Sparkles className="size-4" />
          <div>
            <AlertTitle>Conta ativada com sucesso!</AlertTitle>
            <AlertDescription>
              Bem-vindo(a) ao bicoX! Envie sua foto de perfil abaixo para
              desbloquear anúncios e propostas.
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* US04 Mandatory Avatar Warning */}
      {missingAvatar && (
        <Alert variant="warning">
          <Camera className="size-5" />
          <div>
            <AlertTitle>Foto de perfil obrigatória</AlertTitle>
            <AlertDescription>
              Você precisa cadastrar uma foto pública de perfil antes de criar
              anúncios ou enviar propostas de serviço.
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Profile Header + Avatar Upload Card */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative">
              <Avatar className="size-24 sm:size-28 border-4 border-secondary shadow-xs">
                <AvatarImage
                  src={avatarUrl ?? undefined}
                  alt={fullName}
                />
                <AvatarFallback className="text-2xl font-bold">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-card hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-60"
                aria-label="Alterar foto de perfil"
              >
                {uploadingAvatar ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Camera className="size-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarFileChange}
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  {fullName}
                </h1>
                <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                  <MapPin className="size-3.5 text-primary" />
                  {city} — {state}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Badge variant="outline">
                  <Star className="size-3.5 fill-amber-400 text-amber-500" />
                  {Number(profile.rating_avg).toFixed(1)} ({profile.rating_count}{" "}
                  {profile.rating_count === 1 ? "avaliação" : "avaliações"})
                </Badge>

                {missingAvatar ? (
                  <Badge variant="warning">Foto pendente</Badge>
                ) : (
                  <Badge variant="success">
                    <CheckCircle2 className="size-3" /> Foto verificada
                  </Badge>
                )}

                {hasPixKey ? (
                  <Badge variant="success">
                    <Wallet className="size-3" /> Pix ativo
                  </Badge>
                ) : (
                  <Badge variant="outline">Pix não cadastrado</Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={missingAvatar ? "default" : "outline"}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                >
                  {uploadingAvatar ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Comprimindo e enviando...
                    </>
                  ) : (
                    <>
                      <Camera className="size-4" />
                      {missingAvatar ? "Enviar foto obrigatória" : "Trocar foto"}
                    </>
                  )}
                </Button>
                <Button type="button" size="sm" variant="ghost" asChild>
                  <Link href={`/perfil/${profile.id}`}>
                    <ExternalLink className="size-3.5" />
                    Ver perfil público
                  </Link>
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                JPG, PNG ou WebP. A imagem é comprimida automaticamente no seu
                navegador.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Public Profile & Skills (US04) */}
      <Card>
        <CardHeader>
          <CardTitle>Perfil Público e Habilidades</CardTitle>
          <CardDescription>
            Essas informações aparecem quando você anuncia um serviço ou envia
            propostas como prestador.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePublicProfile} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profileName">Nome de exibição</Label>
              <Input
                id="profileName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={savingPublic}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="bio">Sobre você / Experiência (Bio)</Label>
                <span className="text-xs text-muted-foreground">
                  {bio.length}/500
                </span>
              </div>
              <Textarea
                id="bio"
                maxLength={500}
                placeholder="Conte brevemente quais tipos de serviços rápidos você realiza, sua experiência e diferenciais..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={savingPublic}
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="skillInput">Tags de Habilidades (Prestador)</Label>
              <div className="flex gap-2">
                <Input
                  id="skillInput"
                  placeholder="Ex.: Montador, Eletricista, Limpeza..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill(skillInput);
                    }
                  }}
                  disabled={savingPublic}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => addSkill(skillInput)}
                  disabled={savingPublic || !skillInput.trim()}
                >
                  <Plus className="size-4" />
                  Adicionar
                </Button>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {skills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="default"
                      className="pl-3 pr-1.5 py-1 text-xs gap-1.5"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="rounded-full p-0.5 hover:bg-white/20 cursor-pointer"
                        aria-label={`Remover ${skill}`}
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <p className="text-xs text-muted-foreground">
                  Sugestões rápidas (toque para adicionar):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.filter(
                    (s) =>
                      !skills.some(
                        (existing) =>
                          existing.toLowerCase() === s.toLowerCase()
                      )
                  ).map((suggested) => (
                    <button
                      key={suggested}
                      type="button"
                      onClick={() => addSkill(suggested)}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground hover:border-primary hover:bg-secondary hover:text-primary transition-colors cursor-pointer"
                    >
                      <Plus className="size-3" />
                      {suggested}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button type="submit" disabled={savingPublic} className="w-full sm:w-auto">
              {savingPublic ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Salvando perfil...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Salvar perfil público
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Pix Key Section (US04 + US11) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="size-5 text-primary" />
            Chave Pix para Recebimentos
          </CardTitle>
          <CardDescription>
            Obrigatória para aceitar contratações como prestador e receber pelos
            serviços concluídos. Seus dados Pix são privados e protegidos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePix} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pixKeyType">Tipo de chave</Label>
                <Select
                  value={pixKeyType}
                  onValueChange={(value) => {
                    setPixKeyType(value as PixKeyType);
                    setPixKey("");
                  }}
                  disabled={savingPix}
                >
                  <SelectTrigger id="pixKeyType">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {PIX_KEY_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pixKey">Chave Pix</Label>
                <Input
                  id="pixKey"
                  placeholder={
                    currentPixMeta?.placeholder ?? "Selecione o tipo primeiro"
                  }
                  value={
                    pixKeyType === "CPF"
                      ? formatCpf(pixKey)
                      : pixKeyType === "PHONE"
                      ? formatPhone(pixKey)
                      : pixKey
                  }
                  onChange={(e) => setPixKey(e.target.value)}
                  disabled={savingPix || !pixKeyType}
                />
              </div>
            </div>

            {/* Quick autofill shortcuts from user's own verified data */}
            <div className="flex flex-wrap gap-2 text-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPixKeyType("CPF");
                  setPixKey(privateProfile.cpf);
                }}
              >
                Usar meu CPF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPixKeyType("EMAIL");
                  setPixKey(privateProfile.email);
                }}
              >
                Usar meu e-mail
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPixKeyType("PHONE");
                  setPixKey(privateProfile.phone);
                }}
              >
                Usar meu telefone
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button type="submit" disabled={savingPix || !pixKeyType}>
                {savingPix ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Salvando Pix...
                  </>
                ) : (
                  <>
                    <KeyRound className="size-4" />
                    Salvar chave Pix
                  </>
                )}
              </Button>

              {hasPixKey && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={handleClearPix}
                  disabled={savingPix}
                >
                  <Trash2 className="size-4" />
                  Remover chave
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Private Data & Address */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            Dados Privados e Endereço
          </CardTitle>
          <CardDescription>
            Visíveis apenas para você. Atualizar sua cidade atualiza
            automaticamente o feed de serviços.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-muted/60 p-3.5 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">E-mail</p>
              <p className="font-medium truncate">{privateProfile.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">CPF</p>
              <p className="font-medium">{formatCpf(privateProfile.cpf)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Nascimento</p>
              <p className="font-medium">
                {privateProfile.birth_date.split("-").reverse().join("/")}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAddress} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="editPhone">Telefone com DDD</Label>
                <Input
                  id="editPhone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  disabled={savingAddress}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="editCep">CEP</Label>
                <div className="flex gap-2">
                  <Input
                    id="editCep"
                    inputMode="numeric"
                    value={zipCode}
                    onChange={(e) => {
                      const formatted = formatCep(e.target.value);
                      setZipCode(formatted);
                      if (onlyDigits(formatted).length === 8) {
                        void lookupCep(formatted);
                      }
                    }}
                    disabled={savingAddress}
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    onClick={() => void lookupCep(zipCode)}
                    disabled={savingAddress || loadingCep}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="editStreet">Rua / Logradouro</Label>
                <Input
                  id="editStreet"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  disabled={savingAddress}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="editNumber">Número</Label>
                <Input
                  id="editNumber"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  disabled={savingAddress}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="editComplement">Complemento</Label>
                <Input
                  id="editComplement"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  disabled={savingAddress}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="editNeighborhood">Bairro</Label>
                <Input
                  id="editNeighborhood"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  disabled={savingAddress}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="editCity">Cidade</Label>
                <Input
                  id="editCity"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={savingAddress}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="editState">UF</Label>
                <Select
                  value={state}
                  onValueChange={setState}
                  disabled={savingAddress}
                >
                  <SelectTrigger id="editState">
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

            <Button type="submit" variant="outline" disabled={savingAddress}>
              {savingAddress ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Salvando endereço...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Atualizar telefone e endereço
                </>
              )}
            </Button>
          </form>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="text-sm">
              <p className="font-semibold">Encerrar sessão</p>
              <p className="text-xs text-muted-foreground">
                Sair da sua conta neste dispositivo.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              onClick={handleSignOut}
            >
              <LogOut className="size-4" />
              Sair
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
