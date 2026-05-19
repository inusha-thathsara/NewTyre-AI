export const TYRE_SIZE_RE = /^\d{3}\/\d{2}R\d{2}$/;

const TYRE_SIZE_EXTRACT_RE = /\d{3}\/\d{2}R\d{2}/;

export const UNREADABLE_SIZE = "UNKNOWN00";

export function normalizeTyreSizeCandidate(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function extractTyreSize(raw: string): string | null {
  const normalized = normalizeTyreSizeCandidate(raw);

  if (normalized === UNREADABLE_SIZE) {
    return null;
  }

  if (TYRE_SIZE_RE.test(normalized)) {
    return normalized;
  }

  const match = normalized.match(TYRE_SIZE_EXTRACT_RE);
  if (match && TYRE_SIZE_RE.test(match[0])) {
    return match[0];
  }

  return null;
}
