export type SavedListItem = {
  id: number;
  resourceId: number;
  title: string;
  link: string;
  category: string;
  note: string;
  savedAt: string;
};

export type MyLearningApiResponse =
  | { status: "success"; message: string; item?: SavedListItem; items?: SavedListItem[] }
  | { status: "validation-error"; message: string; fieldErrors: { note?: string; resourceId?: string } }
  | { status: "request-error"; message: string }
  | { status: "not-found"; message: string }
  | { status: "duplicate"; message: string }
  | { status: "save-error"; message: string };

export function parseMyLearningResponse(raw: unknown): SavedListItem[] {
  if (
    typeof raw !== "object" ||
    raw === null ||
    !("items" in raw) ||
    !Array.isArray((raw as { items: unknown }).items)
  ) {
    return [];
  }
  const items: SavedListItem[] = [];
  for (const entry of (raw as { items: unknown[] }).items) {
    const record = entry as Record<string, unknown>;
    if (
      typeof record.id !== "number" ||
      typeof record.resourceId !== "number" ||
      typeof record.title !== "string" ||
      typeof record.link !== "string" ||
      typeof record.category !== "string" ||
      typeof record.savedAt !== "string"
    ) {
      continue;
    }
    items.push({
      id: record.id,
      resourceId: record.resourceId,
      title: record.title,
      link: record.link,
      category: record.category,
      note: typeof record.note === "string" ? record.note : "",
      savedAt: record.savedAt,
    });
  }
  return items;
}

export async function fetchMyLearning(): Promise<SavedListItem[]> {
  const response = await fetch("/api/my-learning", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return parseMyLearningResponse(await response.json());
}
