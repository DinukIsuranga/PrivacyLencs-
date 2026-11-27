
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

  // 3. Detect email addresses
  const emailRegex =
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

  function findMatches(
    regex: RegExp,
    type: SensitiveItem["type"]
  ) {
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      detectedItems.push({
        type,
        value: match[0],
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
