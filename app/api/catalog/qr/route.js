import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/seo";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  let target = `${siteUrl}/catalogo`;
  if (id) {
    if (!UUID.test(id)) {
      return NextResponse.json({ success: false, message: "Producto inválido." }, { status: 400 });
    }
    const { data } = await createSupabasePublicClient()
      .from("products")
      .select("id")
      .eq("id", id)
      .eq("is_active", true)
      .maybeSingle();
    if (!data) {
      return NextResponse.json({ success: false, message: "Producto no encontrado." }, { status: 404 });
    }
    target = `${siteUrl}/product/${id}`;
  }

  const png = await QRCode.toBuffer(target, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320,
    color: { dark: "#0B0D12", light: "#FFFFFF" },
  });

  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
