import crypto from "crypto";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { UserRole } from "@/lib/rbac/permissions";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  hasCustomPassword: boolean;
  facilityId?: number;
  facilityName?: string;
  createdAt: string;
}

interface StoredMemoryUser {
  profile: UserProfile;
  passwordHash?: string | null;
}

function rowToProfile(row: typeof schema.userProfiles.$inferSelect): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    role: row.role as UserRole,
    isActive: row.isActive ?? true,
    hasCustomPassword: Boolean(row.passwordHash),
    facilityId: row.facilityId ?? undefined,
    facilityName: row.facilityName ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

// Local/offline memory fallback when DATABASE_URL is unset in dev
const memoryProfiles = new Map<string, StoredMemoryUser>();

export async function getUserProfile(userId: string): Promise<UserProfile | undefined> {
  const db = getDb();
  if (!db) return memoryProfiles.get(userId)?.profile;
  try {
    const [row] = await db.select().from(schema.userProfiles).where(eq(schema.userProfiles.id, userId));
    return row ? rowToProfile(row) : undefined;
  } catch (err: any) {
    console.warn("[users.ts] getUserProfile DB fallback:", err?.message);
    return memoryProfiles.get(userId)?.profile;
  }
}

export async function findAuthUserByEmail(
  email: string
): Promise<{ profile: UserProfile; passwordHash: string | null } | undefined> {
  const normalized = email.trim().toLowerCase();
  const db = getDb();
  if (!db) {
    for (const entry of memoryProfiles.values()) {
      if (entry.profile.email.toLowerCase() === normalized) {
        return { profile: entry.profile, passwordHash: entry.passwordHash ?? null };
      }
    }
    return undefined;
  }

  try {
    const [row] = await db
      .select()
      .from(schema.userProfiles)
      .where(sql`lower(${schema.userProfiles.email}) = ${normalized}`);
    if (!row) return undefined;
    return { profile: rowToProfile(row), passwordHash: row.passwordHash ?? null };
  } catch (err: any) {
    console.warn("[users.ts] findAuthUserByEmail DB fallback:", err?.message);
    return undefined;
  }
}

export async function createUserProfile(input: {
  id?: string;
  email: string;
  fullName: string;
  role?: UserRole;
  passwordHash?: string;
  facilityId?: number;
  facilityName?: string;
}): Promise<UserProfile> {
  const id = input.id || `staff_${crypto.randomBytes(8).toString("hex")}`;
  const email = input.email.trim().toLowerCase();
  const profile: UserProfile = {
    id,
    email,
    fullName: input.fullName.trim(),
    role: input.role ?? "CLINIC_NURSE",
    isActive: true,
    hasCustomPassword: Boolean(input.passwordHash),
    facilityId: input.facilityId,
    facilityName: input.facilityName,
    createdAt: new Date().toISOString(),
  };

  const db = getDb();
  if (!db) {
    memoryProfiles.set(profile.id, { profile, passwordHash: input.passwordHash ?? null });
    return profile;
  }

  try {
    const [row] = await db
      .insert(schema.userProfiles)
      .values({
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        passwordHash: input.passwordHash ?? null,
        isActive: true,
        facilityId: input.facilityId ?? null,
        facilityName: input.facilityName ?? null,
      })
      .onConflictDoNothing()
      .returning();
    return row ? rowToProfile(row) : profile;
  } catch (err: any) {
    console.warn("[users.ts] createUserProfile DB fallback:", err?.message);
    memoryProfiles.set(profile.id, { profile, passwordHash: input.passwordHash ?? null });
    return profile;
  }
}

export async function updateUserRole(
  userId: string,
  role: UserRole,
  facilityId?: number,
  facilityName?: string,
  options?: { isActive?: boolean; passwordHash?: string }
): Promise<UserProfile | undefined> {
  const db = getDb();
  if (!db) {
    const existing = memoryProfiles.get(userId);
    if (!existing) return undefined;
    const updated: UserProfile = {
      ...existing.profile,
      role,
      facilityId: facilityId ?? existing.profile.facilityId,
      facilityName: facilityName ?? existing.profile.facilityName,
      isActive: options?.isActive ?? existing.profile.isActive,
      hasCustomPassword: options?.passwordHash ? true : existing.profile.hasCustomPassword,
    };
    memoryProfiles.set(userId, {
      profile: updated,
      passwordHash: options?.passwordHash ?? existing.passwordHash,
    });
    return updated;
  }

  const updateSet: Record<string, unknown> = {
    role,
    updatedAt: new Date(),
  };
  if (facilityId !== undefined) updateSet.facilityId = facilityId;
  if (facilityName !== undefined) updateSet.facilityName = facilityName;
  if (options?.isActive !== undefined) updateSet.isActive = options.isActive;
  if (options?.passwordHash !== undefined) updateSet.passwordHash = options.passwordHash;

  const [row] = await db
    .update(schema.userProfiles)
    .set(updateSet)
    .where(eq(schema.userProfiles.id, userId))
    .returning();
  return row ? rowToProfile(row) : undefined;
}

export async function listUserProfiles(): Promise<UserProfile[]> {
  const db = getDb();
  if (!db) return Array.from(memoryProfiles.values()).map((e) => e.profile);
  const rows = await db.select().from(schema.userProfiles);
  return rows.map(rowToProfile);
}
