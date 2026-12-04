import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { AppShell, type ShellUser } from "@/components/layout/app-shell";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "bicoX — Serviços rápidos na sua cidade",
  description:
    "Plataforma de serviços rápidos onde você pode contratar ou prestar serviços na sua cidade com pagamento protegido.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f9f6e",
};

async function getShellUser(): Promise<ShellUser | null> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, avatar_url, city, state")
      .eq("id", user.id)
      .maybeSingle();

    return {
      id: user.id,
      email: user.email ?? "",
      fullName: profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      city: profile?.city ?? null,
      state: profile?.state ?? null,
      hasProfile: Boolean(profile),
    };
  } catch {
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isConfigured } = getSupabaseConfig();
  const user = await getShellUser();

  return (
    <html lang="pt-BR" className={plusJakarta.variable}>
      <body className="font-sans">
        <AppShell user={user} isSupabaseConfigured={isConfigured}>
          {children}
        </AppShell>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
