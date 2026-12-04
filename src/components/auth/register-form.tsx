"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  formatCep,
  formatCpf,
  formatPhone,
  GENDER_OPTIONS,
  getMaxAdultBirthDate,
  isAdult,
  isValidCpf,
  onlyDigits,
  UF_LIST,
  type GenderType,
} from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface ViaCepResponse {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

interface RegisterFormProps {
  userEmail?: string;
  initialError?: string;
}

export function RegisterForm({ userEmail, initialError }: RegisterFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<GenderType | "">("");
  const [phone, setPhone] = useState("");

  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  const [loadingCep, setLoadingCep] = useState(false);
  const [cepFeedback, setCepFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const maxBirthDate = getMaxAdultBirthDate();
  const cleanCpf = onlyDigits(cpf);
  const cpfTouchedInvalid = cleanCpf.length === 11 && !isValidCpf(cleanCpf);
  const birthDateInvalid = Boolean(birthDate && !isAdult(birthDate));

  async function lookupViaCep(rawDigits: string) {
    const cleanCep = onlyDigits(rawDigits);
    if (cleanCep.length !== 8) return;

    setLoadingCep(true);
    setCepFeedback(null);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      if (!res.ok) throw new Error("Falha ao consultar CEP");
      const data = (await res.json()) as ViaCepResponse;

      if (data.erro) {
        setCepFeedback(
          "CEP não encontrado. Verifique os números ou preencha o endereço manualmente."
        );
        return;
      }

      if (data.logradouro) setStreet(data.logradouro);
      if (data.bairro) setNeighborhood(data.bairro);
      if (data.localidade) setCity(data.localidade);
      if (data.uf) setState(data.uf.toUpperCase());
      setCepFeedback("Endereço preenchido automaticamente via ViaCEP.");
    } catch {
      setCepFeedback(
        "Não foi possível consultar o ViaCEP agora. Preencha manualmente."
      );
    } finally {
      setLoadingCep(false);
    }
  }

  function handleCepChange(value: string) {
    const formatted = formatCep(value);
    setZipCode(formatted);
    setCepFeedback(null);
    const digits = onlyDigits(formatted);
    if (digits.length === 8) {
      void lookupViaCep(digits);
    }
  }

  function validateForm(): string | null {
    if (fullName.trim().length < 3 || !fullName.trim().includes(" ")) {
      return "Informe seu nome completo (nome e sobrenome).";
    }

    if (!isValidCpf(cpf)) {
      return "CPF inválido. Confira os 11 dígitos informados.";
    }

    if (!birthDate) {
      return "Informe sua data de nascimento.";
    }

    if (!isAdult(birthDate)) {
      return "Cadastro permitido apenas para maiores de 18 anos.";
    }

    if (!gender) {
      return "Selecione uma opção no campo Sexo.";
    }

    const cleanPhone = onlyDigits(phone);
    if (cleanPhone.length < 10 || cleanPhone.length > 11) {
      return "Informe um telefone válido com DDD.";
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

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "complete_user_registration",
        {
          p_full_name: fullName.trim(),
          p_cpf: onlyDigits(cpf),
          p_birth_date: birthDate,
          p_gender: gender as GenderType,
          p_phone: onlyDigits(phone),
          p_zip_code: onlyDigits(zipCode),
          p_street: street.trim(),
          p_number: number.trim(),
          p_complement: complement.trim(),
          p_neighborhood: neighborhood.trim(),
          p_city: city.trim(),
          p_state: state.trim().toUpperCase(),
        }
      );

      if (rpcError) {
        if (
          rpcError.code === "23505" ||
          rpcError.message.toLowerCase().includes("cpf")
        ) {
          setError("Este CPF já está cadastrado em outra conta.");
        } else {
          setError(rpcError.message || "Não foi possível salvar seu cadastro.");
        }
        setLoading(false);
        return;
      }

      toast.success("Cadastro concluído com sucesso!");
      router.replace("/");
      router.refresh();
    } catch {
      setError(
        "Erro ao conectar com o servidor. Verifique sua conexão e tente novamente."
      );
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-xl mx-auto">
      <CardHeader className="pb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Etapa 2 de 2
        </p>
        <CardTitle className="text-2xl">Complete seu cadastro</CardTitle>
        <CardDescription>
          {userEmail ? (
            <>
              E-mail confirmado: <strong className="text-foreground">{userEmail}</strong>. Preencha seus dados para acessar o Feed da sua cidade.
            </>
          ) : (
            "Preencha seus dados pessoais e endereço para acessar o Feed da sua cidade."
          )}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Dados Pessoais */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              1. Dados Pessoais
            </h4>

            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nome completo *</Label>
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Ex.: Maria Aparecida Silva"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  value={cpf}
                  onChange={(e) => setCpf(formatCpf(e.target.value))}
                  aria-invalid={cpfTouchedInvalid}
                  disabled={loading}
                  required
                />
                {cpfTouchedInvalid && (
                  <p className="text-xs font-medium text-destructive">
                    CPF inválido (dígitos verificadores incorretos).
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="birthDate">Data de nascimento *</Label>
                <Input
                  id="birthDate"
                  type="date"
                  max={maxBirthDate}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  aria-invalid={birthDateInvalid}
                  disabled={loading}
                  required
                />
                {birthDateInvalid ? (
                  <p className="text-xs font-medium text-destructive">
                    Permitido apenas para maiores de 18 anos.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Obrigatório ter 18 anos ou mais.
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gender">Sexo *</Label>
                <Select
                  value={gender}
                  onValueChange={(v) => setGender(v as GenderType)}
                  disabled={loading}
                >
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENDER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Telefone com DDD *</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="(11) 98888-7777"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  disabled={loading}
                  required
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Endereço */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <MapPin className="size-3.5 text-primary" />
                2. Endereço Residencial
              </h4>
              <span className="text-xs text-muted-foreground">
                Sua cidade define o feed
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="zipCode">CEP *</Label>
                <div className="flex gap-2">
                  <Input
                    id="zipCode"
                    inputMode="numeric"
                    placeholder="00000-000"
                    value={zipCode}
                    onChange={(e) => handleCepChange(e.target.value)}
                    disabled={loading}
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    onClick={() => void lookupViaCep(zipCode)}
                    disabled={
                      loading || loadingCep || onlyDigits(zipCode).length !== 8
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
                {cepFeedback && (
                  <p className="text-xs text-muted-foreground">{cepFeedback}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="state">UF *</Label>
                <Select
                  value={state}
                  onValueChange={setState}
                  disabled={loading}
                >
                  <SelectTrigger id="state">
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
                <Label htmlFor="street">Rua / Logradouro *</Label>
                <Input
                  id="street"
                  placeholder="Nome da rua ou avenida"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="number">Número *</Label>
                <Input
                  id="number"
                  placeholder="Ex.: 120"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="complement">Complemento (opcional)</Label>
                <Input
                  id="complement"
                  placeholder="Apto, bloco, casa..."
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="neighborhood">Bairro *</Label>
                <Input
                  id="neighborhood"
                  placeholder="Seu bairro"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="city">Cidade *</Label>
              <Input
                id="city"
                placeholder="Sua cidade"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading || cpfTouchedInvalid || birthDateInvalid}
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Salvando cadastro...
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                Concluir cadastro e entrar
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
