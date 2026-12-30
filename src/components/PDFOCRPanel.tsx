
import { useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentLoadingTask,
} from "pdfjs-dist";

import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import {
  extractTextFromCanvases,
  type OCRResult,
} from "../services/ocrService";

import {
  detectSensitiveInformation,
  type SensitiveItem,
} from "../services/detectionService";

import { PDFDocument } from "pdf-lib";

GlobalWorkerOptions.workerSrc = workerSrc;

interface PDFOCRPanelProps {
  file: File;
}

interface PDFPageResult {
  pageNumber: number;
  ocr: OCRResult;
  detectedItems: SensitiveItem[];
  imageUrl: string;
  width: number;
  height: number;
}

// Use the same word-level rectangles for preview and permanent redaction.
function getItemBoxes(page: PDFPageResult, item: SensitiveItem) {
  return page.ocr.words.filter(word =>
    word.start >= 0 && word.end > item.start && word.start < item.end
  ).map(({ bbox }) => ({
    left: Math.max(0, bbox.x0 - 2),
    top: Math.max(0, bbox.y0 - 2),
    right: Math.min(page.width, bbox.x1 + 2),
    bottom: Math.min(page.height, bbox.y1 + 2),
  }));
}

function PDFOCRPanel({ file }: PDFOCRPanelProps) {
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<PDFPageResult[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  // Create a unique key for each detected item
  const getItemKey = (
    pageNumber: number,
    item: SensitiveItem
  ) => `${pageNumber}-${item.start}-${item.end}`;

  // Select or deselect an item
  const toggleSelection = (key: string) => {
    setSelectedKeys((previous) =>
      previous.includes(key)
        ? previous.filter((item) => item !== key)
        : [...previous, key]
    );
  };

  // Scan PDF and detect sensitive information
  const handlePDFOCR = async () => {
    setProcessing(true);
    setResults([]);
    setSelectedKeys([]);
    setError("");
    setProgress("Loading PDF...");

    let loadingTask: PDFDocumentLoadingTask | null = null;

    try {
      const buffer = await file.arrayBuffer();

      loadingTask = getDocument({
        data: new Uint8Array(buffer),
        disableFontFace: true,
      });

      const pdf = await loadingTask.promise;
      const canvases: HTMLCanvasElement[] = [];

      // Render every PDF page to a canvas
      for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
      ) {
        setProgress(
          `Rendering PDF page ${pageNumber} of ${pdf.numPages}...`
        );

        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 3 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Unable to create canvas context.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        context.fillStyle = "#FFFFFF";

        context.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
          background: "#FFFFFF",
        }).promise;

        canvases.push(canvas);
      }

      setProgress("Recognizing text in PDF pages...");

      // Perform OCR on all pages
      const ocrResults = await extractTextFromCanvases(canvases);

      // Detect sensitive information and save page previews
      const pageResults: PDFPageResult[] = ocrResults.map(
        (ocr, index) => ({
          pageNumber: index + 1,
          ocr,
          detectedItems: detectSensitiveInformation(ocr.text),
          imageUrl: canvases[index].toDataURL("image/png"),
          width: canvases[index].width,
          height: canvases[index].height,
        })
      );

      setResults(pageResults);

      const allDetectedKeys = pageResults.flatMap(
        (page) =>
          page.detectedItems.map((item) =>
            getItemKey(page.pageNumber, item)
          )
      );

setSelectedKeys(allDetectedKeys);

setProgress("PDF OCR completed successfully.");
    } catch (err) {
      console.error("PDF OCR error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to process this PDF file."
      );

      setProgress("");
    } finally {
      if (loadingTask) {
        await loadingTask.destroy().catch(() => undefined);
      }

      setProcessing(false);
    }
  };

  // Export PDF with selected information redacted
  const handleExportPDF = async () => {
    if (selectedKeys.length === 0) {
      setError("Please select at least one item to redact.");
      return;
    }

    setProcessing(true);
    setError("");
    setProgress("Creating redacted PDF...");

    try {
      const pdfDoc = await PDFDocument.create();

      for (const page of results) {
        // Load the original rendered PDF page
        const image = new Image();
        image.src = page.imageUrl;
        await image.decode();

        const canvas = document.createElement("canvas");
        canvas.width = page.width;
        canvas.height = page.height;

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Unable to create canvas context.");
        }

        context.drawImage(image, 0, 0);

        // Find selected sensitive items on this page
        const selectedItems = page.detectedItems.filter((item) =>
          selectedKeys.includes(getItemKey(page.pageNumber, item))
        );

        // Permanently cover selected information
        context.fillStyle = "#000000";

        for (const item of selectedItems) {
          const boxes = getItemBoxes(page, item);
          if (!boxes.length) throw new Error("Selected item has no OCR coordinates. Export stopped.");
          for (const { left, top, right, bottom } of boxes) {
            context.fillRect(left, top, right - left, bottom - top);
          }
        }

        // Convert redacted canvas into PNG
        const pngBytes = await fetch(
          canvas.toDataURL("image/png")
        ).then((response) => response.arrayBuffer());

        const pngImage = await pdfDoc.embedPng(pngBytes);

        // Add redacted page to new PDF
        const pdfPage = pdfDoc.addPage([
          page.width,
          page.height,
        ]);

        pdfPage.drawImage(pngImage, {
          x: 0,
          y: 0,
          width: page.width,
          height: page.height,
        });
      }

      // Save the new PDF
      const pdfBytes = await pdfDoc.save();

      // Convert Uint8Array into a compatible ArrayBuffer
      const pdfBuffer = new ArrayBuffer(pdfBytes.length);
      new Uint8Array(pdfBuffer).set(pdfBytes);

      const blob = new Blob([pdfBuffer], {
        type: "application/pdf",
      });

      // Download the redacted PDF
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = "PrivacyLens_Redacted.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Release the URL after download starts
      window.setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);

      setProgress("Redacted PDF exported successfully!");
    } catch (err) {
      console.error("PDF export error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to export the redacted PDF."
      );

      setProgress("");
    } finally {
      setProcessing(false);
    }
  };

  const totalDetected = results.reduce(
    (total, page) => total + page.detectedItems.length,
    0
  );

  return (
    <div className="pdf-ocr-panel">
      <h3>PDF Information Detection</h3>

      <button
        onClick={handlePDFOCR}
        disabled={processing}
      >
        {processing ? "Processing PDF..." : "Scan PDF"}
      </button>

      {progress && <p>{progress}</p>}

      {error && <p className="error">{error}</p>}

      {results.length > 0 && (
        <div className="pdf-ocr-results">
          <h4>OCR Results</h4>

          <p>Total pages scanned: {results.length}</p>

          <p>Sensitive items detected: {totalDetected}</p>

          <p>Selected items: {selectedKeys.length}</p>

          {/* Export Redacted PDF Button */}
          <button
            onClick={handleExportPDF}
            disabled={processing || selectedKeys.length === 0}
          >
            {processing
              ? "Processing..."
              : "Export Redacted PDF"}
          </button>

          {results.map((page) => (
            <div
              key={page.pageNumber}
              className="pdf-page-result"
            >
              <h4>Page {page.pageNumber}</h4>

              {/* PDF page preview with highlights */}
              <div className="pdf-highlight-wrapper">
                <img
                  src={page.imageUrl}
                  alt={`PDF page ${page.pageNumber}`}
                  className="pdf-page-image"
                />

                <div className="pdf-highlight-overlay">
                  {page.detectedItems.map((item, itemIndex) => {
                    const key = getItemKey(
                      page.pageNumber,
                      item
                    );

                    const isSelected = selectedKeys.includes(key);

                    return getItemBoxes(page, item).map(({ left, top, right, bottom }, boxIndex) => (
                      <div
                        key={`${itemIndex}-${boxIndex}`}
                        className={`pdf-highlight-box ${isSelected ? "pdf-selected-highlight" : ""}`}
                        style={{
                          left: `${left / page.width * 100}%`,
                          top: `${top / page.height * 100}%`,
                          width: `${(right - left) / page.width * 100}%`,
                          height: `${(bottom - top) / page.height * 100}%`,
                        }}
                      />
                    ));
                  })}
                </div>
              </div>

              {/* Detection selection list */}
              <div className="pdf-detection-list">
                <h5>Detected Information</h5>

                {page.detectedItems.length > 0 ? (
                  page.detectedItems.map((item, index) => {
                    const key = getItemKey(
                      page.pageNumber,
                      item
                    );

                    return (
                      <label
                        key={`${item.start}-${index}`}
                        className="pdf-detected-item"
                      >
                        <input
                          type="checkbox"
                          checked={selectedKeys.includes(key)}
                          onChange={() => toggleSelection(key)}
                        />

                        <span>
                          <strong>{item.type}:</strong>{" "}
                          {item.value}
                        </span>
                      </label>
                    );
                  })
                ) : (
                  <p>No sensitive information detected.</p>
                )}
              </div>

              <details>
                <summary>View recognized text</summary>
                <pre>{page.ocr.text}</pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PDFOCRPanel;
