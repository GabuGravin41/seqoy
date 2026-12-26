import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getPilotStaffAccounts,
} from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { createUserProfile, findAuthUserByEmail, getUserProfile } from "@/db/repository/users";

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(256),
});

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 10;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const failedAttempts = new Map<string, RateLimitEntry>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function isRateLimited(key: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry) return { limited: false, retryAfterSec: 0 };
  if (now >= entry.resetAt) {
    failedAttempts.delete(key);
    return { limited: false, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { limited: false, retryAfterSec: 0 };
}

function recordFailure(key: string): void {
  const now = Date.now();
  // Prune stale entries opportunistically to prevent unbounded memory growth
  if (failedAttempts.size > 1000) {
    for (const [k, v] of failedAttempts.entries()) {
      if (now >= v.resetAt) failedAttempts.delete(k);
    }
  }
  const existing = failedAttempts.get(key);
  if (!existing || now >= existing.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

function clearFailures(keys: string[]): void {
  for (const key of keys) {
    failedAttempts.delete(key);
  }
}

function constantTimeCompare(provided: string, expected: string): boolean {
  const hashProvided = crypto.createHash("sha256").update(provided).digest();
  const hashExpected = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(hashProvided, hashExpected);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipKey = `ip:${ip}`;
    const ipCheck = isRateLimited(ipKey);
    if (ipCheck.limited) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSec) } }
      );
    }

    const body = loginSchema.parse(await req.json());
    const email = body.email.trim().toLowerCase();
    const emailKey = `email:${email}`;

    const emailCheck = isRateLimited(emailKey);
    if (emailCheck.limited) {
      return NextResponse.json(
        { error: "Too many login attempts for this account. Please try again later." },
        { status: 429, headers: { "Retry-After": String(emailCheck.retryAfterSec) } }
      );
    }

    // 1. Check provisioned per-user staff account in Postgres first
    const dbAccount = await findAuthUserByEmail(email);
    if (dbAccount) {
      if (!dbAccount.profile.isActive) {
        return NextResponse.json({ error: "This staff account has been deactivated" }, { status: 403 });
      }
      if (dbAccount.passwordHash) {
        const valid = verifyPassword(body.password, dbAccount.passwordHash);
        if (!valid) {
          recordFailure(ipKey);
          recordFailure(emailKey);
          return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

        clearFailures([ipKey, emailKey]);

        const token = await createSessionToken({
          userId: dbAccount.profile.id,
          email: dbAccount.profile.email,
          fullName: dbAccount.profile.fullName,
          role: dbAccount.profile.role,
          facilityName: dbAccount.profile.facilityName || "Assigned Facility",
        });

        const response = NextResponse.json({ success: true, user: dbAccount.profile });
        response.cookies.set(SESSION_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        return response;
      }
    }

    // 2. Bootstrap / pilot accounts configured via env (AUTH_ADMIN_PASSWORD / AUTH_STAFF_PASSWORD)
    const configuredAdminPassword = process.env.AUTH_ADMIN_PASSWORD;
    if (process.env.NODE_ENV === "production" && !configuredAdminPassword) {
      return NextResponse.json(
        { error: "Authentication service is misconfigured. Contact your system administrator." },
        { status: 503 }
      );
    }

    const adminPassword = configuredAdminPassword || "seqoy2026!";
    const staffPassword = process.env.AUTH_STAFF_PASSWORD || adminPassword;

    const accounts = getPilotStaffAccounts();
    const account = accounts.find((a) => a.email === email);

    if (!account) {
      recordFailure(ipKey);
      recordFailure(emailKey);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const expectedPassword = account.role === "SYSTEM_ADMIN" ? adminPassword : staffPassword;
    if (!constantTimeCompare(body.password, expectedPassword)) {
      recordFailure(ipKey);
      recordFailure(emailKey);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    clearFailures([ipKey, emailKey]);

    let profile = await getUserProfile(account.id);
    if (!profile) {
      profile = await createUserProfile({
        id: account.id,
        email: account.email,
        fullName: account.fullName,
        role: account.role,
        facilityName: account.facilityName,
      });
    }

    if (!profile.isActive) {
      return NextResponse.json({ error: "This staff account has been deactivated" }, { status: 403 });
    }

    const token = await createSessionToken({
      userId: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: profile.role,
      facilityName: profile.facilityName || account.facilityName,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        facilityName: profile.facilityName || account.facilityName,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Enter a valid email and password" }, { status: 400 });
    }
    return NextResponse.json({ error: error?.message || "Login failed" }, { status: 500 });
  }
}
