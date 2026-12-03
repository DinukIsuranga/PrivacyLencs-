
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

function PDFOCRPanel({ file }: PDFOCRPanelProps) {
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<PDFPageResult[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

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
        const viewport = page.getViewport({ scale: 1.3 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Unable to create canvas context.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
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

                    const isSelected =
                      selectedKeys.includes(key);

                    const matchingWords = page.ocr.words.filter(
                    (word) =>
                      word.start >= 0 &&
                      word.end > item.start &&
                      word.start < item.end
                  );

                  if (item.type === "EMAIL") {
                    console.log(
                      "EMAIL:",
                      item.value,
                      "START:",
                      item.start,
                      "END:",
                      item.end
                    );

                    console.log(
                      "MATCHING WORD DETAILS:",
                      JSON.stringify(
                        matchingWords.map((word) => ({
                          text: word.text,
                          start: word.start,
                          end: word.end,
                          x0: word.bbox.x0,
                          y0: word.bbox.y0,
                          x1: word.bbox.x1,
                          y1: word.bbox.y1,
                        })),
                        null,
                        2
                      )
                    );
                  }

                  if (matchingWords.length === 0) return null;

                  // Calculate horizontal boundaries
                  const x0 = Math.min(
                    ...matchingWords.map((word) => word.bbox.x0)
                  );

                  const x1 = Math.max(
                    ...matchingWords.map((word) => word.bbox.x1)
                  );

                  // Use median values to avoid unusually tall OCR boxes
                  const yTops = matchingWords
                    .map((word) => word.bbox.y0)
                    .sort((a, b) => a - b);

                  const yBottoms = matchingWords
                    .map((word) => word.bbox.y1)
                    .sort((a, b) => a - b);

                  const middle = Math.floor(matchingWords.length / 2);

                  const y0 = yTops[middle];
                  const y1 = yBottoms[middle];

                  // Small padding
                  const paddingX = 2;
                  const paddingY = 2;

                  const left = Math.max(0, x0 - paddingX);
                  const top = Math.max(0, y0 - paddingY);

                  const right = Math.min(page.width, x1 + paddingX);
                  const bottom = Math.min(page.height, y1 + paddingY);

                  return (
                    <div
                      key={itemIndex}
                      className={`pdf-highlight-box ${
                        isSelected ? "pdf-selected-highlight" : ""
                      }`}
                      style={{
                        left: `${(left / page.width) * 100}%`,
                        top: `${(top / page.height) * 100}%`,
                        width: `${((right - left) / page.width) * 100}%`,
                        height: `${((bottom - top) / page.height) * 100}%`,
                      }}
                    />
                  );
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
