
import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type PDFDocumentLoadingTask,
  type RenderTask,
} from "pdfjs-dist";

import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerSrc;

interface PDFPreviewProps {
  file: File;
}

function PDFPreview({ file }: PDFPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setError("");
    setPdf(null);
    setNumPages(0);
    setPageNumber(1);

    const loadPDF = async () => {
      try {
        const buffer = await file.arrayBuffer();

        if (cancelled) return;

        loadingTask = getDocument({
          data: new Uint8Array(buffer),
        });

        const loadedPDF = await loadingTask.promise;

        if (cancelled) return;

        setPdf(loadedPDF);
        setNumPages(loadedPDF.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError("Unable to load this PDF file.");
          setLoading(false);
        }
      }
    };

    loadPDF();

    return () => {
      cancelled = true;

      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [file]);

  // Render selected PDF page
  useEffect(() => {
    if (!pdf || !canvasRef.current) return;

    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdf.getPage(pageNumber);

        if (cancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");

        if (!context) return;

        const viewport = page.getViewport({ scale: 1.3 });

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
      } catch {
        if (!cancelled) {
          setError("Unable to display this PDF page.");
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber]);

  if (loading) {
    return <p>Loading PDF...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  return (
    <div className="pdf-preview">
      <h3>PDF Preview</h3>

      <canvas ref={canvasRef} />

      <div className="pdf-controls">
        <button
          onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
          disabled={pageNumber <= 1}
        >
          Previous
        </button>

        <span>
          Page {pageNumber} of {numPages}
        </span>

        <button
          onClick={() =>
            setPageNumber((p) => Math.min(numPages, p + 1))
          }
          disabled={pageNumber >= numPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default PDFPreview;
