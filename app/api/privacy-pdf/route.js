import { NextResponse } from "next/server";
import { privacyPdfUrl } from "@/lib/footerSettings";
import { getFooterSettings } from "@/lib/footerServer";

export const dynamic = "force-dynamic";

// Redirige siempre al PDF de política de privacidad vigente (subido en el panel
// o al documento por defecto), para usarlo desde enlaces del sitio.
export async function GET(request) {
  const settings = await getFooterSettings();
  const target = privacyPdfUrl(settings);
  return NextResponse.redirect(new URL(target, request.url), {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}
