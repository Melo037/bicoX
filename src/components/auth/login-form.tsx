"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn, Mail, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  formatCpf,
  isValidCpf,
  isValidEmail,
  onlyDigits,
} from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LoginFormProps {
  nextPath?: string;
  initialError?: string;
}

export function LoginForm({ nextPath = "/", initialError }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [loading, setLoading] = useState(false);

  const trimmedId = identifier.trim();
  const isCpfMode =
    trimmedId.length > 0 &&
    !trimmedId.includes("@") &&
    /^[\d.\-\s]+$/.test(trimmedId);

  function handleIdentifierChange(raw: string) {
    if (!raw.includes("@") && /^[\d.\-\s]*$/.test(raw)) {
      const digits = onlyDigits(raw);
      setIdentifier(digits.length > 0 ? formatCpf(digits) : "");
    } else {
      setIdentifier(raw);
    }
  }

  async function resolvePostLoginDestination() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return "/";

    const { data: privateProfile } = await supabase
      .from("profile_private")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!privateProfile) {
      return "/completar-cadastro";
    }

    return nextPath;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!trimmedId) {
      setError("Informe seu e-mail ou CPF.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve ter no mínimo 8 caracteres.");
      return;
    }

    setLoading(true);
    try {
      if (isCpfMode) {
        const cleanCpf = onlyDigits(trimmedId);
        if (!isValidCpf(cleanCpf)) {
          setError("CPF inválido. Verifique os números digitados.");
          setLoading(false);
          return;
        }

        const res = await fetch("/api/auth/login-cpf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cpf: cleanCpf, password }),
        });

        const payload = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;

        if (!res.ok || !payload?.ok) {
          setError(payload?.error ?? "CPF ou senha inválidos.");
          setLoading(false);
          return;
        }
      } else {
        if (!isValidEmail(trimmedId)) {
          setError("Informe um e-mail válido ou um CPF com 11 dígitos.");
          setLoading(false);
          return;
        }

        const supabase = createClient();
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedId.toLowerCase(),
          password,
        });

        if (signInError) {
          const msg = signInError.message.toLowerCase();
          if (msg.includes("email not confirmed")) {
            setError(
              "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada e spam."
            );
          } else {
            setError("E-mail ou senha inválidos.");
          }
          setLoading(false);
          return;
        }
      }

      const destination = await resolvePostLoginDestination();
      toast.success("Login realizado com sucesso!");
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Erro ao conectar com o servidor. Tente novamente.");
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-2xl">Entrar no bicoX</CardTitle>
        <CardDescription>
          Acesse sua conta usando seu <strong>e-mail</strong> ou{" "}
          <strong>CPF</strong>
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="identifier">E-mail ou CPF</Label>
              {trimmedId.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  {isCpfMode ? (
                    <>
                      <CreditCard className="size-3.5" /> Modo CPF
                    </>
                  ) : (
                    <>
                      <Mail className="size-3.5" /> Modo E-mail
                    </>
                  )}
                </span>
              )}
            </div>
            <Input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="seu@email.com ou 000.000.000-00"
              value={identifier}
              onChange={(e) => handleIdentifierChange(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Senha</Label>
              <Link
                href="/esqueci-senha"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Esqueci minha senha
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Mínimo de 8 caracteres"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground cursor-pointer"
                tabIndex={-1}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Entrando...
              </>
            ) : (
              <>
                <LogIn className="size-4" />
                Entrar
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-2 border-t pt-5 text-center text-sm text-muted-foreground">
        <p>
          Ainda não tem conta?{" "}
          <Link
            href="/cadastro"
            className="font-semibold text-primary hover:underline"
          >
            Criar conta grátis
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
