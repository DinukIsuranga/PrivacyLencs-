
import { createWorker } from "tesseract.js";

// Information about each recognized word
export interface OCRWord {
  text: string;
  confidence: number;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

// Complete OCR result
export interface OCRResult {
  text: string;
  confidence: number;
  words: OCRWord[];
}

// Extract text from an image
export async function extractTextFromImage(
  imageFile: File
): Promise<OCRResult> {

  // Create English OCR worker
  const worker = await createWorker("eng");

  try {

    // Recognize image and enable blocks output
    const result = await worker.recognize(
      imageFile,
      {},
      { blocks: true }
    );

    // Get all recognized blocks
    const blocks = result.data.blocks ?? [];

    // Extract words from blocks -> paragraphs -> lines
    const words: OCRWord[] = blocks.flatMap((block) =>
      block.paragraphs.flatMap((paragraph) =>
        paragraph.lines.flatMap((line) =>
          line.words.map((word) => ({
            text: word.text,
            confidence: word.confidence,
            bbox: {
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
            },
          }))
        )
      )
    );

    // Return OCR result
    return {
      text: result.data.text,
      confidence: result.data.confidence,
      words: words,
    };

  } finally {

    // Terminate worker after processing
    await worker.terminate();

  }
}
