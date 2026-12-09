import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import type { UserAccount, UserRole } from "@/types/inventory";

export const SESSION_COOKIE_NAME = "mm_session_user_id";

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "mega-mulya-dev-session-secret"
  );
}

export function signSessionToken(userId: string): string {
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;

  const userId = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(userId)
    .digest("hex");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return userId;
}

export function setSessionCookie(
  response: NextResponse,
  userId: string,
  rememberMe = true
): void {
  response.cookies.set(SESSION_COOKIE_NAME, signSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  });
}

export async function getSessionUser(): Promise<UserAccount | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(rawToken);
  if (!userId) return null;

  const { data: user, error } = await supabase
    .from("users")
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !user) return null;

  return {
    id: user.id,
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    email: user.email,
    no_hp: user.no_hp || "",
    alamat: user.alamat || "",
    foto_profil: user.foto_profil || "/images/default-avatar.svg",
    role: user.role as UserRole,
    created_at: user.created_at || "",
  };
}

export async function requireAuth(
  allowedRoles?: UserRole[]
): Promise<{ user: UserAccount; error?: never } | { user?: never; error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Sesi belum aktif. Silakan login terlebih dahulu." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json(
        {
          error: `Akses ditolak. Fitur ini hanya untuk peran: ${allowedRoles.join(", ")}.`,
        },
        { status: 403 }
      ),
    };
  }

  return { user };
}

export async function parseJsonBody<T = Record<string, unknown>>(
  request: Request
): Promise<{ data: T; error?: never } | { data?: never; error: NextResponse }> {
  try {
    const data = (await request.json()) as T;
    return { data };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Format body JSON tidak valid." },
        { status: 400 }
      ),
    };
  }
}
