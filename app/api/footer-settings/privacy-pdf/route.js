import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { logActivity } from "@/lib/activity";
import { buildFooterSettings, privacyPdfUrl } from "@/lib/footerSettings";
import { compressPdfBytes } from "@/lib/pdfCompress";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { removeProductMedia, validateProductFile } from "@/lib/supabase/storage";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const BUCKET = "product-media";
const FOLDER = "privacy";
const MAX_PDF_BYTES = 25 * 1024 * 1024;
const MIGRATION_FILE = "20261222140000_site_footer_settings.sql";

const noStore = { "Cache-Control": "no-store" };

function migrationError(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "").toLowerCase();
  return code === "42P01" || code === "PGRST205" || message.includes("does not exist") || message.includes("schema cache");
}

export async function POST(request) {
  let uploadedPath = "";
  let supabase;
  let user;
  let oldPdfUrl = "";

  try {
    ({ supabase, user } = await getAuthenticatedSupabase(request));
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ success: false, message: "No se recibió el archivo PDF." }, { status: 400 });
    }

    const file = form.get("file");
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ success: false, message: "Selecciona un archivo PDF." }, { status: 400 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json({ success: false, message: "El PDF supera el máximo de 25 MB." }, { status: 400 });
    }

    const originalName = String(file.name || "Politica-de-Privacidad.pdf").slice(0, 120);
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(originalName);
    const input = Buffer.from(await file.arrayBuffer());
    if (!isPdf || input.subarray(0, 5).toString("latin1") !== "%PDF-") {
      return NextResponse.json({ success: false, message: "El archivo debe ser un PDF válido." }, { status: 400 });
    }

    let compressed;
    try {
      compressed = await compressPdfBytes(input);
    } catch (error) {
      return NextResponse.json({ success: false, message: error.message || "No se pudo comprimir el PDF." }, { status: 400 });
    }

    const { data: current } = await supabase
      .from("site_footer_settings")
      .select("privacy_pdf_url")
      .eq("id", 1)
      .maybeSingle();
    oldPdfUrl = current?.privacy_pdf_url || "";

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "-");
    uploadedPath = `${user.id}/${FOLDER}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(uploadedPath, compressed.bytes, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const pdfUrl = await validateProductFile(supabase, user.id, uploadedPath, FOLDER, MAX_PDF_BYTES, "application/pdf");

    const { data, error } = await supabase
      .from("site_footer_settings")
      .upsert({
        id: 1,
        privacy_pdf_url: pdfUrl,
        privacy_pdf_name: originalName,
        privacy_pdf_original_bytes: compressed.originalBytes,
        privacy_pdf_final_bytes: compressed.finalBytes,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;

    if (oldPdfUrl && oldPdfUrl !== pdfUrl) {
      await removeProductMedia(supabase, [oldPdfUrl]).catch(() => {});
    }

    revalidateTag("footer-settings");
    await logActivity(supabase, user, {
      area: "pagina",
      action: "actualizar",
      description: `el PDF de política de privacidad (${(compressed.finalBytes / 1024).toFixed(1)} KB)`,
    });

    const settings = buildFooterSettings(data);
    const savedBytes = Math.max(0, compressed.originalBytes - compressed.finalBytes);
    const savedPercent = compressed.originalBytes ? Math.round((savedBytes / compressed.originalBytes) * 100) : 0;
    return NextResponse.json(
      {
        success: true,
        settings,
        privacyPdfUrl: privacyPdfUrl(settings),
        compression: {
          originalBytes: compressed.originalBytes,
          finalBytes: compressed.finalBytes,
          savedBytes,
          savedPercent,
        },
        message: savedBytes > 0
          ? `PDF subido y comprimido: ${(compressed.originalBytes / 1024).toFixed(1)} KB → ${(compressed.finalBytes / 1024).toFixed(1)} KB (${savedPercent}% menos).`
          : "PDF subido correctamente.",
      },
      { headers: noStore }
    );
  } catch (error) {
    if (uploadedPath && supabase) {
      await supabase.storage.from(BUCKET).remove([uploadedPath]).catch(() => {});
    }
    if (migrationError(error)) {
      return NextResponse.json(
        { success: false, code: "MIGRATION_REQUIRED", message: `Aplica la migración ${MIGRATION_FILE} para guardar el PDF de privacidad.` },
        { status: 503, headers: noStore }
      );
    }
    logError("Error subiendo el PDF de política de privacidad:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo subir el PDF de política de privacidad." },
      { status: 500, headers: noStore }
    );
  }
}

export async function DELETE(request) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401, headers: noStore });
    }

    const { data: current } = await supabase
      .from("site_footer_settings")
      .select("privacy_pdf_url")
      .eq("id", 1)
      .maybeSingle();
    const oldPdfUrl = current?.privacy_pdf_url || "";

    const { data, error } = await supabase
      .from("site_footer_settings")
      .upsert({
        id: 1,
        privacy_pdf_url: "",
        privacy_pdf_name: "",
        privacy_pdf_original_bytes: 0,
        privacy_pdf_final_bytes: 0,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;

    if (oldPdfUrl) await removeProductMedia(supabase, [oldPdfUrl]).catch(() => {});

    revalidateTag("footer-settings");
    await logActivity(supabase, user, {
      area: "pagina",
      action: "actualizar",
      description: "el PDF de política de privacidad (restaurado al documento por defecto)",
    });

    const settings = buildFooterSettings(data);
    return NextResponse.json({
      success: true,
      settings,
      privacyPdfUrl: privacyPdfUrl(settings),
      message: "Se restauró el PDF de política de privacidad por defecto.",
    });
  } catch (error) {
    if (migrationError(error)) {
      return NextResponse.json(
        { success: false, code: "MIGRATION_REQUIRED", message: `Aplica la migración ${MIGRATION_FILE} para administrar el PDF de privacidad.` },
        { status: 503, headers: noStore }
      );
    }
    logError("Error restaurando el PDF de política de privacidad:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo restaurar el PDF por defecto." },
      { status: 500, headers: noStore }
    );
  }
}
