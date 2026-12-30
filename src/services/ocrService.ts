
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

async function preprocessImage(imageFile: File) {
  const image = new Image();
  const url = URL.createObjectURL(imageFile);

  try {
    image.src = url;
    await image.decode();

    const scale = Math.max(
      1,
      Math.min(
        3,
        4000 / Math.max(
          image.naturalWidth,
          image.naturalHeight
        )
      )
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(
      image.naturalWidth * scale
    );

    canvas.height = Math.round(
      image.naturalHeight * scale
    );

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is not supported.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(
      0, 0, canvas.width, canvas.height
    );

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.filter =
      "grayscale(100%) contrast(130%)";

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return {
      canvas,
      scaleX: canvas.width / image.naturalWidth,
      scaleY: canvas.height / image.naturalHeight,
    };

  } finally {
    URL.revokeObjectURL(url);
  }
}

// Extract text from an image
export async function extractTextFromImage(
  imageFile: File
): Promise<OCRResult> {
  const worker = await createWorker([
  "eng",
  "sin",
  "tam"
]);

  try {
    const { canvas, scaleX, scaleY } =
    await preprocessImage(imageFile);

    await worker.setParameters({
    user_defined_dpi: "300",
    });

    const result = await worker.recognize(
    canvas.toDataURL("image/png"),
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
            x0: Math.floor(word.bbox.x0 / scaleX),
            y0: Math.floor(word.bbox.y0 / scaleY),
            x1: Math.ceil(word.bbox.x1 / scaleX),
            y1: Math.ceil(word.bbox.y1 / scaleY),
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
  const worker = await createWorker([
  "eng",
  "sin",
  "tam"
]);

  try {
  await worker.setParameters({
    user_defined_dpi: "300",
  });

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

