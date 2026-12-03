
import { createWorker } from "tesseract.js";

// Information about each recognized word
export interface OCRWord {
  text: string;
  confidence: number;
  start: number;
  end: number;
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
  const worker = await createWorker("eng");

  try {
    const result = await worker.recognize(
      imageFile,
      {},
      { blocks: true }
    );

    const fullText = result.data.text;
    const blocks = result.data.blocks ?? [];

    // Collect all recognized words
    const rawWords = blocks.flatMap((block) =>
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

    // Match OCR words with their positions in extracted text
    let searchPosition = 0;

    const words: OCRWord[] = rawWords.map((word) => {
      let start = fullText.indexOf(word.text, searchPosition);

      // Try case-insensitive matching if exact matching fails
      if (start === -1) {
        start = fullText.toLowerCase().indexOf(
          word.text.toLowerCase(),
          searchPosition
        );
      }

      const end = start === -1
        ? -1
        : start + word.text.length;

      if (start !== -1) {
        searchPosition = end;
      }

      return {
        ...word,
        start,
        end,
      };
    });

    return {
      text: fullText,
      confidence: result.data.confidence,
      words,
    };

  } finally {
    await worker.terminate();
  }
}


// Extract text from multiple PDF page canvases
export async function extractTextFromCanvases(
  canvases: HTMLCanvasElement[]
): Promise<OCRResult[]> {
  const worker = await createWorker("eng");

  try {
    const pageResults: OCRResult[] = [];

    for (const canvas of canvases) {
      const imageData = canvas.toDataURL("image/png");

      const result = await worker.recognize(
        imageData,
        {},
        { blocks: true }
      );

      const fullText = result.data.text;
      const blocks = result.data.blocks ?? [];

      const rawWords = blocks.flatMap((block) =>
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

      let searchPosition = 0;

      const words: OCRWord[] = rawWords.map((word) => {
        let start = fullText.indexOf(word.text, searchPosition);

        if (start === -1) {
          start = fullText.toLowerCase().indexOf(
            word.text.toLowerCase(),
            searchPosition
          );
        }

        const end =
          start === -1 ? -1 : start + word.text.length;

        if (start !== -1) {
          searchPosition = end;
        }

        return {
          ...word,
          start,
          end,
        };
      });

      pageResults.push({
        text: fullText,
        confidence: result.data.confidence,
        words,
      });
    }

    return pageResults;
  } finally {
    await worker.terminate();
  }
}

