
import { useState } from "react";

import {
  extractTextFromImage,
  type OCRResult,
} from "../services/ocrService";

import {
  detectSensitiveInformation,
  type SensitiveItem,
} from "../services/detectionService";

interface OCRPanelProps {
  file: File;
  previewUrl: string;
}

function getItemKey(item: SensitiveItem) {
  return `${item.type}-${item.start}-${item.end}`;
}

function OCRPanel({ file, previewUrl }: OCRPanelProps) {
  const [result, setResult] = useState<OCRResult | null>(null);
  const [detectedItems, setDetectedItems] = useState<SensitiveItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [imageSize, setImageSize] = useState({
    width: 0,
    height: 0,
  });

  const handleOCR = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    setDetectedItems([]);
    setSelectedKeys([]);

    try {
      const ocrResult = await extractTextFromImage(file);
      const items = detectSensitiveInformation(ocrResult.text);

      setResult(ocrResult);
      setDetectedItems(items);
    } catch (err) {
      console.error("OCR Error:", err);
      setError("Unable to extract text from this image.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.text);
      alert("Text copied successfully!");
    } catch {
      setError("Unable to copy text.");
    }
  };

  const handleSelectItem = (key: string) => {
    setSelectedKeys((previous) =>
      previous.includes(key)
        ? previous.filter((item) => item !== key)
        : [...previous, key]
    );
  };

  const handleSelectAll = () => {
    setSelectedKeys(detectedItems.map(getItemKey));
  };

  const handleClearAll = () => {
    setSelectedKeys([]);
  };
  
const handleRedactAndDownload = async () => {
  if (!result || selectedKeys.length === 0) {
    return;
  }

  try {
    // Load original image
    const image = new Image();
    image.src = previewUrl;

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(
        new Error("Unable to load original image.")
      );
    });

    // Create canvas
    const canvas = document.createElement("canvas");

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is not supported.");
    }

    // Draw original image
    context.drawImage(image, 0, 0);

    // Get only selected sensitive information
    const selectedItems = detectedItems.filter((item) =>
      selectedKeys.includes(getItemKey(item))
    );

    // Draw permanent black rectangles
    selectedItems.forEach((item) => {
      const matchingWords = result.words.filter(
        (word) =>
          word.start >= 0 &&
          word.end > item.start &&
          word.start < item.end
      );

      matchingWords.forEach((word) => {
        const x = Math.max(0, word.bbox.x0 - 2);
        const y = Math.max(0, word.bbox.y0 - 2);

        const right = Math.min(
          canvas.width,
          word.bbox.x1 + 2
        );

        const bottom = Math.min(
          canvas.height,
          word.bbox.y1 + 20
        );

        context.fillStyle = "#000000";

        context.fillRect(
          x,
          y,
          right - x,
          bottom - y
        );
      });
    });

    // Export flattened PNG
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((resultBlob) => {
        if (resultBlob) {
          resolve(resultBlob);
        } else {
          reject(new Error("Image export failed."));
        }
      }, "image/png");
    });

    // Download image
    const downloadUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download =
      `${file.name.replace(/\.[^/.]+$/, "")}-redacted.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(downloadUrl);

  } catch (err) {
    console.error("Redaction Error:", err);
    setError("Unable to redact and download the image.");
  }
};

  return (
    <div className="ocr-panel">

      <h3>Image Text Recognition</h3>

      {/* Original image with highlight overlay */}
      <div className="image-preview-wrapper">
        <img
          src={previewUrl}
          alt="Document preview"
          className="preview-image"
          onLoad={(event) => {
            setImageSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            });
          }}
        />

        {result && imageSize.width > 0 && (
          <div className="highlight-overlay">
            {detectedItems.map((item) => {
              const key = getItemKey(item);
              const isSelected = selectedKeys.includes(key);

              const matchingWords = result.words.filter(
                (word) =>
                  word.start >= 0 &&
                  word.end > item.start &&
                  word.start < item.end
              );

              return matchingWords.map((word, index) => (
                <span
                  key={`${key}-${index}`}
                  className={`highlight-box ${
                    isSelected ? "selected-highlight" : ""
                  }`}
                  title={`${item.type}: ${item.value}`}
                  style={{
                    left: `${(word.bbox.x0 / imageSize.width) * 100}%`,
                    top: `${(word.bbox.y0 / imageSize.height) * 100}%`,
                    width: `${
                      ((word.bbox.x1 - word.bbox.x0) /
                        imageSize.width) *
                      100
                    }%`,
                    height: `${
                      ((Math.min(
                        word.bbox.y1 + 40,
                        imageSize.height
                      ) - word.bbox.y0) /
                        imageSize.height) *
                      100
                    }%`,
                  }}
                />
              ));
            })}
          </div>
        )}
      </div>

      <button onClick={handleOCR} disabled={loading}>
        {loading ? "Processing..." : "Extract Text"}
      </button>

      {loading && <p>Reading image text. Please wait...</p>}

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="ocr-results">

          <h3>OCR Results</h3>

          <p>Confidence: {result.confidence.toFixed(2)}%</p>

          <p>Detected Words: {result.words.length}</p>

          <textarea
            value={result.text}
            readOnly
            rows={10}
          />

          <button onClick={handleCopy}>
            Copy Extracted Text
          </button>

          {/* Detection Results */}
          <div className="detection-results">

            <h3>Sensitive Information Detection</h3>

            <p>Total Detected: {detectedItems.length}</p>

            {detectedItems.length > 0 ? (
              <>
                <div className="selection-controls">
                  <button onClick={handleSelectAll}>
                    Select All
                  </button>

                  <button onClick={handleClearAll}>
                    Clear All
                  </button>
                </div>

                {detectedItems.map((item) => {
                  const key = getItemKey(item);

                  return (
                    <label
                      className="detected-item"
                      key={key}
                    >
                      <input
                        type="checkbox"
                        checked={selectedKeys.includes(key)}
                        onChange={() => handleSelectItem(key)}
                      />

                      <div>
                        <strong>{item.type}</strong>
                        <p>{item.value}</p>
                      </div>
                    </label>
                  );
                })}

                <p>
                  Selected for redaction: {selectedKeys.length}
                </p>

                <button
                  onClick={handleRedactAndDownload}
                  disabled={selectedKeys.length === 0}
                >
                  <span>Redact & Download Image</span>
                </button>

              </>
            ) : (
              <p>No sensitive information detected.</p>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default OCRPanel;
