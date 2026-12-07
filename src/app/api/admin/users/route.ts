import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createUserProfile,
  findAuthUserByEmail,
  listUserProfiles,
  updateUserRole,
} from "@/db/repository/users";
import { hashPassword } from "@/lib/auth/password";
import { requirePermission } from "@/lib/rbac/server";
import { logAudit } from "@/lib/security/audit";

const ROLE_ENUM = z.enum([
  "CLINIC_NURSE",
  "BED_MANAGER",
  "BLOOD_BANK_OFFICER",
  "COUNTY_DIRECTOR",
  "COMMUNITY_PROMOTER",
  "SYSTEM_ADMIN",
]);

export async function GET() {
  const auth = await requirePermission("canManageSystem");
  if (!auth.ok) return auth.response;

  const users = await listUserProfiles();
  return NextResponse.json({ users });
}

const createStaffSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: ROLE_ENUM.default("CLINIC_NURSE"),
  facilityId: z.coerce.number().int().optional(),
  facilityName: z.string().optional(),
});

/** Provision a new per-user clinical staff account with salted scrypt password hash. */
export async function POST(req: NextRequest) {
  const auth = await requirePermission("canManageSystem");
  if (!auth.ok) return auth.response;

  try {
    const body = createStaffSchema.parse(await req.json());
    const existing = await findAuthUserByEmail(body.email);
    if (existing) {
      return NextResponse.json({ error: "A staff account with that email already exists" }, { status: 409 });
    }

    const passwordHash = hashPassword(body.password);
    const user = await createUserProfile({
      email: body.email,
      fullName: body.fullName,
      role: body.role,
      passwordHash,
      facilityId: body.facilityId,
      facilityName: body.facilityName,
    });

    await logAudit(auth.actor, "USER_CREATE", "user_profile", user.id, {
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid staff payload" }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to create staff account" }, { status: 500 });
  }
}

const updateRoleSchema = z.object({
  userId: z.string().min(1),
  role: ROLE_ENUM,
  facilityId: z.coerce.number().int().optional(),
  facilityName: z.string().optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(8).optional(),
});

/** Only a SYSTEM_ADMIN can assign roles, deactivate accounts, or reset passwords. */
export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("canManageSystem");
  if (!auth.ok) return auth.response;

  try {
    const body = updateRoleSchema.parse(await req.json());
    const passwordHash = body.newPassword ? hashPassword(body.newPassword) : undefined;
    const updated = await updateUserRole(body.userId, body.role, body.facilityId, body.facilityName, {
      isActive: body.isActive,
      passwordHash,
    });
    if (!updated) return NextResponse.json({ error: "User profile not found" }, { status: 404 });

    await logAudit(auth.actor, "USER_ROLE_ASSIGN", "user_profile", body.userId, {
      role: body.role,
      isActive: body.isActive,
      passwordReset: Boolean(passwordHash),
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid update payload", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to update user" }, { status: 500 });
  }
}
