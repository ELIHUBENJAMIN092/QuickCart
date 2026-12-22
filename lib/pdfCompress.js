import { PDFDocument } from "pdf-lib";

// Recomprime el PDF empaquetando los objetos en flujos comprimidos. Si el
// resultado no es más pequeño, conserva el archivo original.
export async function compressPdfBytes(input) {
  const original = Buffer.isBuffer(input) ? input : Buffer.from(input);
  let pdf;
  try {
    pdf = await PDFDocument.load(original, { updateMetadata: false });
  } catch {
    throw new Error("El archivo no es un PDF válido o está protegido.");
  }

  const saved = Buffer.from(await pdf.save({ useObjectStreams: true, addDefaultPage: false }));
  const bytes = saved.length < original.length ? saved : original;
  return {
    bytes,
    originalBytes: original.length,
    finalBytes: bytes.length,
  };
}
