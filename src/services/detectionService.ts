
export interface SensitiveItem {
  type: "NIC" | "PHONE" | "EMAIL" | "ADDRESS";
  value: string;
  start: number;
  end: number;
}

export function detectSensitiveInformation(
  text: string
): SensitiveItem[] {

  const detectedItems: SensitiveItem[] = [];

  // Sri Lankan NIC detection
  const nicRegex =
    /\b(?:\d{9}[VvXx]|(?:19|20)\d{10})\b/g;

  // Mobile, landline and multiline phone numbers
  const phoneRegex =
    /(?<![\w+])(?:\+94|0094|0)[\s.-]?[1-9](?:[\s.-]?\d){8}(?!\d)/g;

  // Email detection with OCR spacing support
  const emailRegex =
    /\b[A-Za-z0-9._%+-]+[ \t]*@[ \t]*[A-Za-z0-9-]+(?:[ \t]*\.[ \t]*[A-Za-z0-9-]+)*[ \t]*\.[ \t]*[A-Za-z]{2,63}\b/gi;

  // Street address detection
  const addressRegex =
    /\b(?:No\.?[ \t]*)?\d{1,5}[A-Za-z]?(?:[/-][A-Za-z0-9]+)?[ \t]*,?[ \t]+[A-Za-z][A-Za-z0-9 .'-]{0,80}?\b(?:Road|Rd|Street|St|Lane|Mawatha|Avenue|Ave|Place|Drive|Terrace|Gardens|Junction|Close|Crescent|Court)\b\.?(?:[,\s]+[A-Za-z][A-Za-z ,.'-]{0,70}?\s+\d{2,5}\b)?(?:[,\s]+Sri[ \t]+Lanka\b)?/gi;
    
  // Address detection using surrounding context
  const contextualAddressRegex =
    /(?:Residential address|Permanent address|Postal address|Home address|Address|I reside at|I live at)\s*:?\s*([\s\S]{5,180}?)(?=\s*(?:Email\s*:|Phone\s*:|Telephone\s*:|Mobile\s*:|NIC(?: number)?\s*:|My telephone|My phone|Contact number\s*:)|\.(?=\s+[A-Z])|\n\s*\n|$)/gi;

  function addItem(
    type: SensitiveItem["type"],
    value: string,
    start: number,
    end: number
  ) {
    if (start < 0 || end <= start) return;

    detectedItems.push({
      type,
      value,
      start,
      end,
    });
  }

  function findMatches(
    regex: RegExp,
    type: SensitiveItem["type"]
  ) {
    for (const match of text.matchAll(regex)) {
      if (match.index === undefined) continue;

      const rawValue = match[0];

      const value =
        type === "EMAIL"
          ? rawValue
              .replace(/\s*@\s*/g, "@")
              .replace(/\s*\.\s*/g, ".")
              .trim()
          : rawValue;

      addItem(
        type,
        value,
        match.index,
        match.index + rawValue.length
      );
    }
  }

  // Run standard detection rules
  findMatches(nicRegex, "NIC");
  findMatches(phoneRegex, "PHONE");
  findMatches(emailRegex, "EMAIL");
  findMatches(addressRegex, "ADDRESS");

  // Run contextual address detection
  for (const match of text.matchAll(
    contextualAddressRegex
  )) {
    if (match.index === undefined) continue;

    const rawAddress = match[1];
    const value = rawAddress.trim();

    if (value.length < 5) continue;

    const leadingSpaces =
      rawAddress.length -
      rawAddress.trimStart().length;

    const start =
      match.index +
      match[0].length -
      rawAddress.length +
      leadingSpaces;

    addItem(
      "ADDRESS",
      value,
      start,
      start + value.length
    );
  }

  // Remove exact duplicates
  const uniqueItems = Array.from(
    new Map(
      detectedItems.map((item) => [
        `${item.type}-${item.start}-${item.end}`,
        item,
      ])
    ).values()
  );

  // Remove smaller matches contained in larger matches
  return uniqueItems
    .filter(
      (item) =>
        !uniqueItems.some(
          (other) =>
            other.type === item.type &&
            other.start <= item.start &&
            other.end >= item.end &&
            (
              other.start < item.start ||
              other.end > item.end
            )
        )
    )
    .sort((a, b) => a.start - b.start);
}
