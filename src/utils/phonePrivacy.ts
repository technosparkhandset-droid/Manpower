// Shared utility for detecting Bangladeshi & international phone numbers in chat messages
// Handles English digits (0-9), Bengali digits (০-৯), spaces, dashes, dots, parentheses, and +880 prefixes.

const BENGALI_TO_ASCII: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizeDigits(input: string): string {
  return (input || '').replace(/[০-৯]/g, (d) => BENGALI_TO_ASCII[d] ?? d);
}

/**
 * Checks whether a chat message contains a phone number (especially BD mobile numbers
 * like 017..., 016..., 015..., 019..., 014..., 013..., 018..., +8801..., even when separated
 * by spaces, hyphens, dots, slashes, or written in Bengali digits).
 */
export function containsPhoneNumber(rawText: string): boolean {
  if (!rawText || typeof rawText !== 'string') return false;
  const normalized = normalizeDigits(rawText);

  // Strip separators between digits inside digit-heavy runs to catch obfuscations like:
  // "017 1234 5678", "017-12-34-56-78", "+880 1712.345.678", "০১৭১ ২ ৩ ৪ ৫ ৬ ৭ ৮"
  const collapsedSeparators = normalized.replace(/(?<=\d)[\s\-._/()]+(?=\d)/g, '');

  // Check for Bangladesh mobile patterns: +8801[3-9]xxxxxxxx, 8801[3-9]xxxxxxxx, 01[3-9]xxxxxxxx
  const bdMobileRegex = /(?:\+?880|0)1[3-9]\d{8}\b/;
  if (bdMobileRegex.test(collapsedSeparators)) return true;

  // Also check slightly shorter/partial suspicious BD prefix runs like "01712345678" without word boundary
  const bdContinuousRegex = /(?:\+?88)?01[3-9]\d{8}/;
  if (bdContinuousRegex.test(collapsedSeparators)) return true;

  // Also detect any standalone 10 to 14 digit number sequence (general phone numbers)
  const genericPhoneRegex = /(?<!\d)\d{10,14}(?!\d)/;
  if (genericPhoneRegex.test(collapsedSeparators)) return true;

  // Detect spaced-out phone tokens like "017 1234 5678" or "০১৩১২ ৩৪৫৬৭৮" across multiple groups
  const digitRuns = normalized.match(/(?:\+?88\s*)?01[3-9](?:[\s\-._/()]*\d){8}/);
  if (digitRuns) return true;

  return false;
}
