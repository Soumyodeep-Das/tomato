import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { STORAGE_BUCKETS } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedContext } from "@/server/auth";
import { getDb } from "@/server/db";
import { projectAttachments, projects } from "@/server/db/schema";

/**
 * Generates a short-lived signed download URL for a project attachment
 * after enforcing draft/participant visibility rules.
 */
export async function GET(
  _request: Request,
  context: {
    params: Promise<{ projectId: string; attachmentId: string }>;
  }
) {
  const { projectId, attachmentId } = await context.params;
  if (
    !z.uuid().safeParse(projectId).success ||
    !z.uuid().safeParse(attachmentId).success
  ) {
    return NextResponse.json({ error: "Invalid identifier" }, { status: 400 });
  }

  const db = getDb();
  const [row] = await db
    .select({
      storagePath: projectAttachments.storagePath,
      fileName: projectAttachments.fileName,
      projectStatus: projects.status,
      clientId: projects.clientId,
      assignedFreelancerId: projects.assignedFreelancerId,
    })
    .from(projectAttachments)
    .innerJoin(projects, eq(projectAttachments.projectId, projects.id))
    .where(
      and(
        eq(projectAttachments.id, attachmentId),
        eq(projectAttachments.projectId, projectId)
      )
    )
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }

  const ctx = await getAuthenticatedContext();
  const viewerId = ctx?.profile?.id;
  const isParticipant =
    Boolean(viewerId) &&
    (viewerId === row.clientId || viewerId === row.assignedFreelancerId);

  const canAccess =
    row.projectStatus === "open" ||
    row.projectStatus === "completed" ||
    isParticipant;

  if (!canAccess) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(STORAGE_BUCKETS.PROJECT_ATTACHMENTS)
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
