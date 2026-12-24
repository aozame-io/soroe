/** pdf.js's worker script, read as a module where no worker is served (pdfjs.ts). It has no types of its own. */
declare module 'pdfjs-dist/build/pdf.worker.min.mjs' {
  export const WorkerMessageHandler: unknown;
}

// oxlint-disable-next-line no-var -- a global that pdf.js looks for is declared with `var`
declare var pdfjsWorker: unknown;
