"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Compass,
  LogOut,
  MapPin,
  PlusCircle,
  User,
  Zap,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/validators";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export interface ShellUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  city: string | null;
  state: string | null;
  hasProfile: boolean;
}

interface AppShellProps {
  children: React.ReactNode;
  user: ShellUser | null;
  isSupabaseConfigured: boolean;
}

const NAV_ITEMS = [
  { href: "/", label: "Feed", icon: Compass },
  { href: "/anunciar", label: "Anunciar", icon: PlusCircle },
  { href: "/meus-servicos", label: "Meus Serviços", icon: Briefcase },
  { href: "/perfil", label: "Perfil", icon: User },
] as const;

const AUTH_ROUTES = [
  "/login",
  "/cadastro",
  "/esqueci-senha",
  "/redefinir-senha",
  "/completar-cadastro",
];

export function AppShell({
  children,
  user,
  isSupabaseConfigured,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isAuthPage = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const missingAvatar = Boolean(user && (!user.avatarUrl || !user.avatarUrl.trim()));

  async function handleSignOut() {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Não foi possível sair. Tente novamente.");
      return;
    }
    toast.success("Você saiu da sua conta.");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {!isSupabaseConfigured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-950 flex items-center justify-center gap-2">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" />
          <span>
            Configure <code className="font-mono font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
            <code className="font-mono font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> no arquivo{" "}
            <code className="font-mono font-semibold">.env.local</code> e reinicie o servidor.
          </span>
        </div>
      )}

      {/* Top Navigation Bar (Clean Desktop Menu + Compact Mobile Header) */}
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 md:h-16 max-w-5xl items-center justify-between gap-3 px-4">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2 font-extrabold tracking-tight text-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Zap className="size-4 fill-current" />
            </span>
            <span className="text-lg">
              bico<span className="text-primary">X</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const showDot = href === "/perfil" && missingAvatar;

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  <span>{label}</span>
                  {showDot && (
                    <span
                      title="Foto de perfil obrigatória pendente"
                      className="size-2 rounded-full bg-amber-500"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {user?.city && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                <MapPin className="size-3.5 text-primary" />
                {user.city}
                {user.state ? `, ${user.state}` : ""}
              </span>
            )}

            {user ? (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative rounded-full text-muted-foreground"
                  aria-label="Notificações"
                  onClick={() =>
                    toast.info("Você ainda não possui novas notificações.")
                  }
                >
                  <Bell className="size-5" />
                </Button>

                <Link href="/perfil" className="relative flex items-center">
                  <Avatar className="size-8 md:size-9 border border-border">
                    <AvatarImage
                      src={user.avatarUrl ?? undefined}
                      alt={user.fullName ?? "Perfil"}
                    />
                    <AvatarFallback className="text-xs">
                      {getInitials(user.fullName ?? user.email)}
                    </AvatarFallback>
                  </Avatar>
                  {missingAvatar && (
                    <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-amber-500 ring-2 ring-card" />
                  )}
                </Link>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="hidden md:inline-flex text-muted-foreground hover:text-destructive"
                  title="Sair da conta"
                >
                  <LogOut className="size-4" />
                  <span className="sr-only lg:not-sr-only">Sair</span>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">Entrar</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/cadastro">Criar conta</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 w-full mx-auto max-w-5xl px-4 py-5 md:py-8",
          !isAuthPage && "pb-24 md:pb-10"
        )}
      >
        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar */}
      {!isAuthPage && (
        <nav
          aria-label="Navegação inferior"
          className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-md md:hidden pb-safe"
        >
          <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-1.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const showDot = href === "/perfil" && missingAvatar;

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "relative flex items-center justify-center rounded-full px-3 py-1 transition-colors",
                      isActive && "bg-secondary"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-5",
                        isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                      )}
                    />
                    {showDot && (
                      <span className="absolute top-0.5 right-2 size-2 rounded-full bg-amber-500 ring-2 ring-card" />
                    )}
                  </span>
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
