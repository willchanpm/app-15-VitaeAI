export async function loadPdfWorker(): Promise<string> {
    if (typeof window === "undefined") return "";
    
    // Get the actual path to the worker
    // In pdfjs-dist v5, the worker file is now .mjs instead of .js
    const workerSrc = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  
    // Return the path directly — no Blob needed
    return workerSrc.default;
  }
  