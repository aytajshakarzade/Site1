import { z } from "zod";

type T = (key: string) => string;
export const loginSchema = (t: T) =>
  z.object({
    email: z.string().trim().min(1, t("required")).email(t("email")),
    password: z.string().min(1, t("required")),
  });
export const signupSchema = (t: T) =>
  z
    .object({
      fullName: z.string().trim().min(2, t("nameMin")).max(80, t("max")),
      email: z.string().trim().min(1, t("required")).email(t("email")),
      password: z.string().min(8, t("passwordMin")).regex(/[A-Za-zА-Яа-яƏəĞğİıÖöŞşÜüÇç]/, t("passwordRules")).regex(/\d/, t("passwordRules")),
      confirm: z.string().min(1, t("required")),
      consent: z.boolean().refine((v) => v, t("consent")),
    })
    .refine((d) => d.password === d.confirm, { path: ["confirm"], message: t("passwordMatch") });
export const emailSchema = (t: T) => z.object({ email: z.string().trim().min(1, t("required")).email(t("email")) });
export const newPasswordSchema = (t: T) =>
  z
    .object({ password: z.string().min(8, t("passwordMin")).regex(/\d/, t("passwordRules")), confirm: z.string() })
    .refine((d) => d.password === d.confirm, { path: ["confirm"], message: t("passwordMatch") });

export function passwordScore(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-zа-яəğıöşüç]/.test(p) && /[A-ZА-ЯƏĞİÖŞÜÇ]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, p.length < 6 ? 0 : s);
}

/** Maps Supabase auth errors to translation keys. */
export function authErrorKey(message?: string, code?: string) {
  const m = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid_credentials")) return "errInvalid";
  if (m.includes("already registered") || m.includes("user_already_exists") || m.includes("already been registered")) return "errExists";
  if (m.includes("not confirmed") || m.includes("email_not_confirmed")) return "errNotConfirmed";
  if (m.includes("rate") || m.includes("too many")) return "errRate";
  return "errGeneric";
}
