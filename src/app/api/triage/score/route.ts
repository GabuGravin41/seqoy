import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { evaluateClinicalRisk } from "@/lib/clinical/risk-scorer";
import { getServerSession } from "@/lib/auth/session";

const triageInputSchema = z.object({
  hasSevereHeadache: z.boolean().optional(),
  hasBlurredVision: z.boolean().optional(),
  hasSevereSwelling: z.boolean().optional(),
  hasVaginalBleeding: z.boolean().optional(),
  hasHighFever: z.boolean().optional(),
  hasReducedFetalMovement: z.boolean().optional(),
  hasSevereAbdominalPain: z.boolean().optional(),
  systolicBp: z.coerce.number().int().min(40).max(300).optional(),
  diastolicBp: z.coerce.number().int().min(20).max(200).optional(),
  gestationalWeeks: z.coerce.number().int().min(1).max(45).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const input = triageInputSchema.parse(await req.json());
    const result = evaluateClinicalRisk(input);

    return NextResponse.json({
      success: true,
      triage: result,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid triage payload", details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: error.message || "Invalid triage payload" }, { status: 400 });
  }
}
