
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
}

function OCRPanel({ file }: OCRPanelProps) {
  const [result, setResult] = useState<OCRResult | null>(null);
  const [detectedItems, setDetectedItems] = useState<SensitiveItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleOCR = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    setDetectedItems([]);

    try {
      // Step 1: Extract text from image
      const ocrResult = await extractTextFromImage(file);

      setResult(ocrResult);

      // Step 2: Detect sensitive information
      const items = detectSensitiveInformation(ocrResult.text);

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

  return (
    <div className="ocr-panel">
      <h3>Image Text Recognition</h3>

      <button onClick={handleOCR} disabled={loading}>
        {loading ? "Processing..." : "Extract Text"}
      </button>

      {loading && <p>Reading image text. Please wait...</p>}

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="ocr-results">
          <h3>OCR Results</h3>

          <p>
            Confidence: {result.confidence.toFixed(2)}%
          </p>

          <p>
            Detected Words: {result.words.length}
          </p>

          <textarea
            value={result.text}
            readOnly
            rows={10}
          />

          <button onClick={handleCopy}>
            Copy Extracted Text
          </button>

          {/* Sensitive Information Results */}
          <div className="detection-results">
            <h3>Sensitive Information Detection</h3>

            <p>
              Total Detected: {detectedItems.length}
            </p>

            {detectedItems.length > 0 ? (
              detectedItems.map((item, index) => (
                <div className="detected-item" key={`${item.start}-${index}`}>
                  <strong>{item.type}</strong>
                  <p>{item.value}</p>
                </div>
              ))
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
