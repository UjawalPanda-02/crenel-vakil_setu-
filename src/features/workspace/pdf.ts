export async function openPDF(file: File) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/pdfjs/build/pdf.worker.min.mjs";
  const base = location.origin + "/pdfjs/";
  return pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    verbosity: 0,
    cMapUrl: base + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: base + "standard_fonts/",
    iccUrl: base + "iccs/",
    wasmUrl: base + "wasm/",
    enableXfa: false,
  });
}
export async function inspect(file: File) {
  if (
    !file.size ||
    file.size > 50 * 1024 * 1024 ||
    !file.name.toLowerCase().endsWith(".pdf") ||
    !(await file.slice(0, 1024).text()).includes("%PDF-")
  )
    throw new Error("Invalid PDF");
  const task = await openPDF(file);
  try {
    const pdf = await task.promise;
    await pdf.getPage(1);
    return pdf.numPages;
  } finally {
    await task.destroy();
  }
}
