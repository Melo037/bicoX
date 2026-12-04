import type { Enums } from "@/supabase/database.types";

export type GenderType = Enums<"gender_type">;
export type PixKeyType = Enums<"pix_key_type">;

export const GENDER_OPTIONS: { value: GenderType; label: string }[] = [
  { value: "FEMININO", label: "Feminino" },
  { value: "MASCULINO", label: "Masculino" },
  { value: "OUTRO", label: "Outro" },
  { value: "PREFIRO_NAO_INFORMAR", label: "Prefiro não informar" },
];

export const PIX_KEY_TYPE_OPTIONS: {
  value: PixKeyType;
  label: string;
  placeholder: string;
}[] = [
  { value: "CPF", label: "CPF", placeholder: "000.000.000-00" },
  { value: "EMAIL", label: "E-mail", placeholder: "voce@exemplo.com" },
  { value: "PHONE", label: "Telefone", placeholder: "(11) 98888-7777" },
  {
    value: "RANDOM",
    label: "Chave Aleatória",
    placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  },
];

export const SUGGESTED_SKILLS: string[] = [
  "Montador",
  "Eletricista",
  "Encanador",
  "Limpeza",
  "Mecânico",
  "Pintor",
  "Jardineiro",
  "Pedreiro",
  "Ajudante Geral",
  "Marceneiro",
  "Chaveiro",
  "Frete / Mudança",
  "Técnico em TI",
  "Diarista",
];

export const UF_LIST = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9)
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function isValidCpf(rawCpf: string): boolean {
  const cpf = onlyDigits(rawCpf);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === Number(cpf[10]);
}

export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Validates that birthDate (YYYY-MM-DD) corresponds to at least 18 years old
 * in America/Sao_Paulo timezone (matching Postgres trigger private.trg_validate_profile_private).
 */
export function isAdult(birthDateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) return false;

  const [year, month, day] = birthDateStr.split("-").map(Number);
  if (!year || !month || !day || year < 1900) return false;

  // Validate calendar date didn't overflow (e.g. Feb 30)
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number);

  const [todayYear, todayMonth, todayDay] = todayParts;
  let age = todayYear - year;
  if (todayMonth < month || (todayMonth === month && todayDay < day)) {
    age--;
  }

  return age >= 18;
}

export function getMaxAdultBirthDate(): string {
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .split("-");
  const maxYear = Number(todayParts[0]) - 18;
  return `${maxYear}-${todayParts[1]}-${todayParts[2]}`;
}

export function validatePixKey(
  key: string,
  type: PixKeyType
): { valid: boolean; normalized: string; message?: string } {
  const trimmed = key.trim();
  if (!trimmed) {
    return { valid: false, normalized: "", message: "Informe a chave Pix." };
  }

  switch (type) {
    case "CPF": {
      const digits = onlyDigits(trimmed);
      if (!isValidCpf(digits)) {
        return {
          valid: false,
          normalized: digits,
          message: "Informe um CPF válido para a chave Pix.",
        };
      }
      return { valid: true, normalized: digits };
    }
    case "EMAIL": {
      const lower = trimmed.toLowerCase();
      if (!isValidEmail(lower)) {
        return {
          valid: false,
          normalized: lower,
          message: "Informe um e-mail válido para a chave Pix.",
        };
      }
      return { valid: true, normalized: lower };
    }
    case "PHONE": {
      const digits = onlyDigits(trimmed);
      if (digits.length < 10 || digits.length > 13) {
        return {
          valid: false,
          normalized: digits,
          message: "Informe um telefone com DDD válido (ex.: 11988887777).",
        };
      }
      return { valid: true, normalized: digits };
    }
    case "RANDOM": {
      if (trimmed.length < 20 || trimmed.length > 64) {
        return {
          valid: false,
          normalized: trimmed,
          message: "Informe uma chave aleatória Pix válida.",
        };
      }
      return { valid: true, normalized: trimmed };
    }
  }
}

export function getInitials(name?: string | null): string {
  if (!name?.trim()) return "BX";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
