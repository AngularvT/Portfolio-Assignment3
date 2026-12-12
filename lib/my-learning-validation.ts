export const MAX_NOTE_LENGTH = 300;

export function validateNoteInput(value: unknown):
  | { ok: true; note: string | null }
  | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: "Note must be text." };
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_NOTE_LENGTH) {
    return {
      ok: false,
      error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, note: trimmed.length > 0 ? trimmed : null };
}

export function validateResourceId(value: unknown):
  | { ok: true; resourceId: number }
  | { ok: false; error: string } {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    return { ok: false, error: "resourceId must be a positive integer." };
  }
  return { ok: true, resourceId: value };
}
