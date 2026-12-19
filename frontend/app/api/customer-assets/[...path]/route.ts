import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { neonPool } from "@/lib/neon/client";

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return new NextResponse("Unauthorized", { status: 401 });
  const { path } = await context.params;
  const assetPath = path.map(decodeURIComponent).join("/");
  const result = await neonPool.query(
    `SELECT ca.data, ca.content_type
       FROM customer_assets ca
       JOIN business_memberships bm ON bm.business_id::text = split_part(ca.path, '/', 1)
      WHERE ca.path = $1 AND bm.user_id = $2 AND bm.is_active = true`,
    [assetPath, session.user.id],
  );
  if (!result.rows[0]) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(result.rows[0].data), {
    headers: { "Content-Type": result.rows[0].content_type, "Cache-Control": "private, max-age=300" },
  });
}
