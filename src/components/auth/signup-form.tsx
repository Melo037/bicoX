"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/validators";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [awaitingEmail, setAwaitingEmail] = useState<string | null>(null);

  async function handleResendEmail() {
    if (!awaitingEmail) return;
    setResending(true);
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: awaitingEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (resendError) {
        toast.error("Aguarde alguns segundos antes de reenviar o e-mail.");
      } else {
        toast.success("E-mail de confirmação reenviado!");
      }
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve conter no mínimo 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        const msg = signUpError.message.toLowerCase();
        if (
          msg.includes("already registered") ||
          msg.includes("already exists")
        ) {
          setError(
            "Este e-mail já está cadastrado. Tente fazer login ou recuperar sua senha."
          );
        } else if (msg.includes("rate limit")) {
          setError(
            "Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente."
          );
        } else {
          setError(
            signUpError.message || "Não foi possível criar sua conta agora."
          );
        }
        setLoading(false);
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setError(
          "Este e-mail já possui uma conta cadastrada. Faça login ou recupere sua senha."
        );
        setLoading(false);
        return;
      }

      // If email confirmation is disabled, session is immediately active -> go to Step 2
      if (data.session) {
        toast.success("Conta criada! Agora complete seus dados cadastrais.");
        router.replace("/completar-cadastro");
        router.refresh();
        return;
      }

      // Standard US01 flow: require email confirmation before Step 2
      setAwaitingEmail(normalizedEmail);
    } catch {
      setError("Erro ao conectar com o servidor. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  if (awaitingEmail) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center pb-3">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mb-3">
            <MailCheck className="size-7" />
          </div>
          <CardTitle className="text-2xl">Confirme seu e-mail</CardTitle>
          <CardDescription>
            Enviamos um link de ativação para{" "}
            <strong className="text-foreground">{awaitingEmail}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert variant="success">
            <CheckCircle2 className="size-4" />
            <div>
              <AlertTitle>Etapa 1 concluída!</AlertTitle>
              <AlertDescription className="mt-1">
                Clique no link que enviamos para o seu e-mail (verifique também
                a caixa de spam). Ao confirmar, você irá direto para a etapa
                final do cadastro.
              </AlertDescription>
            </div>
          </Alert>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleResendEmail}
              disabled={resending}
            >
              {resending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Reenviando...
                </>
              ) : (
                "Reenviar e-mail"
              )}
            </Button>
            <Button className="flex-1" asChild>
              <Link href="/login">Ir para o login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center pb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Etapa 1 de 2
        </p>
        <CardTitle className="text-2xl">Criar conta no bicoX</CardTitle>
        <CardDescription>
          Informe seu e-mail e crie uma senha. Depois da confirmação do e-mail,
          você completará seus dados pessoais.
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
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirmar senha</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Criando conta...
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                Continuar
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-5 text-sm text-muted-foreground">
        Já tem uma conta?{" "}
        <Link
          href="/login"
          className="ml-1 font-semibold text-primary hover:underline"
        >
          Entrar agora
        </Link>
      </CardFooter>
    </Card>
  );
}
