import { cookies } from "next/headers";
import {
  getSavedResources,
  saveResourceToList,
  updateSavedResourceNote,
  removeSavedResource,
} from "./my-learning-store";
import {
  validateNoteInput,
  validateResourceId,
} from "./my-learning-validation";
import type { MyLearningApiResponse } from "./my-learning";

export const LEARNING_LIST_COOKIE = "learning-list-id";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

type IdContext = { params: Promise<{ id: string }> };

async function parseJsonRecord(
  request: Request,
): Promise<{ ok: true; record: Record<string, unknown> } | { ok: false }> {
  try {
    const payload: unknown = await request.json();
    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return { ok: false };
    }
    return { ok: true, record: payload as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

function requestError(message: string): Response {
  return Response.json(
    { status: "request-error", message } satisfies MyLearningApiResponse,
    { status: 400 },
  );
}

function saveError(): Response {
  return Response.json(
    {
      status: "save-error",
      message:
        "Sorry — your learning list could not be updated. Please try again in a moment.",
    } satisfies MyLearningApiResponse,
    { status: 500 },
  );
}

async function readListId(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(LEARNING_LIST_COOKIE)?.value;
}

export async function handleMyLearningGet(): Promise<Response> {
  const cookieStore = await cookies();
  let listId = cookieStore.get(LEARNING_LIST_COOKIE)?.value;
  const isNewList = !listId;
  if (!listId) {
    listId = crypto.randomUUID();
  }
  try {
    const items = await getSavedResources(listId);
    if (isNewList) {
      cookieStore.set(LEARNING_LIST_COOKIE, listId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE_SECONDS,
      });
    }
    return Response.json({ items });
  } catch {
    return saveError();
  }
}

export async function handleMyLearningPost(
  request: Request,
): Promise<Response> {
  const parsed = await parseJsonRecord(request);
  if (!parsed.ok) {
    return requestError(
      "The request body must be a JSON object with a resourceId field.",
    );
  }

  const resourceIdCheck = validateResourceId(parsed.record.resourceId);
  if (!resourceIdCheck.ok) {
    return Response.json(
      {
        status: "validation-error",
        message: "Please fix the errors and try again.",
        fieldErrors: { resourceId: resourceIdCheck.error },
      } satisfies MyLearningApiResponse,
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  let listId = cookieStore.get(LEARNING_LIST_COOKIE)?.value;
  const isNewList = !listId;
  if (!listId) {
    listId = crypto.randomUUID();
  }

  try {
    const result = await saveResourceToList(listId, resourceIdCheck.resourceId);
    if (!result.ok) {
      if (result.reason === "duplicate") {
        return Response.json(
          {
            status: "duplicate",
            message: "This resource is already in your learning list.",
          } satisfies MyLearningApiResponse,
          { status: 409 },
        );
      }
      return Response.json(
        {
          status: "not-found",
          message: "Resource not found.",
        } satisfies MyLearningApiResponse,
        { status: 404 },
      );
    }
    if (isNewList) {
      cookieStore.set(LEARNING_LIST_COOKIE, listId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE_SECONDS,
      });
    }
    return Response.json(
      {
        status: "success",
        message: `Resource "${result.item.title}" saved to your learning list.`,
        item: { ...result.item, note: result.item.note ?? "" },
      } satisfies MyLearningApiResponse,
      { status: 201 },
    );
  } catch {
    return saveError();
  }
}

export async function handleMyLearningPatch(
  request: Request,
  context: IdContext,
): Promise<Response> {
  const { id } = await context.params;
  const listId = await readListId();
  if (!listId) {
    return Response.json(
      {
        status: "not-found",
        message: "No learning list found for this browser.",
      } satisfies MyLearningApiResponse,
      { status: 404 },
    );
  }

  const parsed = await parseJsonRecord(request);
  if (!parsed.ok) {
    return requestError("The request body must be a JSON object with a note field.");
  }

  const noteCheck = validateNoteInput(parsed.record.note);
  if (!noteCheck.ok) {
    return Response.json(
      {
        status: "validation-error",
        message: "Please fix the errors and try again.",
        fieldErrors: { note: noteCheck.error },
      } satisfies MyLearningApiResponse,
      { status: 400 },
    );
  }

  try {
    const updated = await updateSavedResourceNote(listId, id, noteCheck.note);
    if (!updated) {
      return Response.json(
        {
          status: "not-found",
          message: "Saved item not found in your learning list.",
        } satisfies MyLearningApiResponse,
        { status: 404 },
      );
    }
    return Response.json(
      {
        status: "success",
        message: "Note saved.",
        item: { ...updated, note: updated.note ?? "" },
      } satisfies MyLearningApiResponse,
      { status: 200 },
    );
  } catch {
    return saveError();
  }
}

export async function handleMyLearningDelete(
  _request: Request,
  context: IdContext,
): Promise<Response> {
  const { id } = await context.params;
  const listId = await readListId();
  if (!listId) {
    return Response.json(
      {
        status: "not-found",
        message: "No learning list found for this browser.",
      } satisfies MyLearningApiResponse,
      { status: 404 },
    );
  }

  try {
    const removed = await removeSavedResource(listId, id);
    if (!removed) {
      return Response.json(
        {
          status: "not-found",
          message: "Saved item not found in your learning list.",
        } satisfies MyLearningApiResponse,
        { status: 404 },
      );
    }
    return Response.json(
      { status: "success", message: "Removed from your learning list." } satisfies MyLearningApiResponse,
      { status: 200 },
    );
  } catch {
    return saveError();
  }
}
