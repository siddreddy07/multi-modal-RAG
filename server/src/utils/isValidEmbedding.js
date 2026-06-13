const BLOCK_PATTERNS = [
  "enable javascript",
  "enable cookies",
  "just a moment",
  "access denied",
  "captcha",
  "verify you are human"
];

export function isValidForEmbedding(text) {
  const lower = text.toLowerCase();

  const isBlockedPage = BLOCK_PATTERNS.some(p => lower.includes(p));

  const isEmpty = text.trim().length === 0;

  return !(isBlockedPage || isEmpty);
}