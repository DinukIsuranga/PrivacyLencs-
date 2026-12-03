
export interface SensitiveItem {
  type: "NIC" | "PHONE" | "EMAIL";
  value: string;
  start: number;
  end: number;
}

export function detectSensitiveInformation(
  text: string
): SensitiveItem[] {
  const detectedItems: SensitiveItem[] = [];

  // 1. Detect Sri Lankan NIC numbers
  const nicRegex = /\b(?:\d{9}[VvXx]|\d{12})\b/g;

  // 2. Detect Sri Lankan mobile numbers
  const phoneRegex =
    /(?:\+94|0094|0)?[\s-]?7\d{8}\b/g;

  // 3. OCR-tolerant email detection
  const emailRegex =
   /\b[A-Za-z0-9._%+-]+\s*@\s*[A-Za-z0-9-]+(?:\s*\.\s*[A-Za-z0-9-]+)*\s*(?:\.|\s+)\s*(?:com|org|net|edu|gov|lk|io|info|biz|co|me|app|dev|ac|uk|us|in|au|ca)\b/gi;

  function findMatches(
    regex: RegExp,
    type: SensitiveItem["type"]
  ) {
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      detectedItems.push({
        type,
        value: type === "EMAIL"
        ? match[0]
        .replace(/\s*@\s*/g, "@")
        .replace(/\s*\.\s*/g, ".")
        .trim()
      : match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  findMatches(nicRegex, "NIC");
  findMatches(phoneRegex, "PHONE");
  findMatches(emailRegex, "EMAIL");

  return detectedItems.sort((a, b) => a.start - b.start);
}
