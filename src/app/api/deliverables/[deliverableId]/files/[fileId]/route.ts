import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { STORAGE_BUCKETS } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedContext } from "@/server/auth";
import { getDb } from "@/server/db";
import {
  deliverableAttachments,
  deliverables,
  projects,
} from "@/server/db/schema";

/**
 * Private deliverable file download endpoint.
 * Strictly requires an authenticated project participant (owner or assigned freelancer).
 */
export async function GET(
  _request: Request,
  context: {
    params: Promise<{ deliverableId: string; fileId: string }>;
  }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.profile?.onboardingCompleted) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { deliverableId, fileId } = await context.params;
  if (
    !z.uuid().safeParse(deliverableId).success ||
    !z.uuid().safeParse(fileId).success
  ) {
    return NextResponse.json({ error: "Invalid identifier" }, { status: 400 });
  }

  const db = getDb();
  const [row] = await db
    .select({
      storagePath: deliverableAttachments.storagePath,
      fileName: deliverableAttachments.fileName,
      clientId: projects.clientId,
      assignedFreelancerId: projects.assignedFreelancerId,
    })
    .from(deliverableAttachments)
    .innerJoin(
      deliverables,
      eq(deliverableAttachments.deliverableId, deliverables.id)
    )
    .innerJoin(projects, eq(deliverables.projectId, projects.id))
    .where(
      and(
        eq(deliverableAttachments.id, fileId),
        eq(deliverableAttachments.deliverableId, deliverableId)
      )
    )
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const isParticipant =
    ctx.profile.id === row.clientId ||
    ctx.profile.id === row.assignedFreelancerId;

  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(STORAGE_BUCKETS.DELIVERABLES)
    .createSignedUrl(row.storagePath, 60, {
      download: row.fileName,
    });

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate download link" },
      { status: 500 }
    );
  }

  return NextResponse.redirect(data.signedUrl);
}
