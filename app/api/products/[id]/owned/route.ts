import { userOwnsProduct } from "@/lib/products";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Status kepemilikan produk untuk tombol beli di halaman detail (client). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 400 });
  }

  const owned = await userOwnsProduct(userId, id);
  return NextResponse.json(
    { owned },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
