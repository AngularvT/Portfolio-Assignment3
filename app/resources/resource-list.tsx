"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { StoredResource } from "@/lib/resources-store";
import {
  fetchMyLearning,
  type MyLearningApiResponse,
  type SavedListItem,
} from "@/lib/my-learning";
import ResourceCard from "./resource-card";
import MyLearningList from "./my-learning-list";
import styles from "./resources.module.css";

export default function ResourceList() {
  const [resources, setResources] = useState<StoredResource[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedListItem[]>([]);
  const [listError, setListError] = useState("");

  const refreshSaved = useCallback(() => {
    fetchMyLearning()
      .then((items) => {
        setSavedItems(items);
      })
      .catch(() => {
        setListError(
          "Sorry — your learning list could not be loaded. Refresh the page to try again.",
        );
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/resources")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((data: { resources?: StoredResource[] }) => {
        if (!cancelled) {
          setResources(data.resources ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    refreshSaved();
  }, [refreshSaved]);

  const handleSave = useCallback(
    async (resource: StoredResource) => {
      try {
        const response = await fetch("/api/my-learning", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId: resource.id }),
        });
        const result = (await response.json()) as MyLearningApiResponse;
        if (response.ok && result.status === "success") {
          setListError("");
        } else if (result.status === "duplicate") {
          setListError("That resource is already in your learning list.");
        } else {
          setListError(result.message);
        }
      } catch {
        setListError(
          "Sorry — we could not reach the server. Please check your connection and try again.",
        );
      }
      refreshSaved();
    },
    [refreshSaved],
  );

  const handleRemove = useCallback(
    async (id: number) => {
      try {
        const response = await fetch(`/api/my-learning/${id}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          const result = (await response.json()) as MyLearningApiResponse;
          setListError(result.message);
        } else {
          setListError("");
        }
      } catch {
        setListError(
          "Sorry — we could not reach the server. Please check your connection and try again.",
        );
      }
      refreshSaved();
    },
    [refreshSaved],
  );

  const handleSaveNote = useCallback(
    async (id: number, note: string) => {
      try {
        const response = await fetch(`/api/my-learning/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note }),
        });
        const result = (await response.json()) as MyLearningApiResponse;
        if (response.ok && result.status === "success") {
          setListError("");
        } else if (result.status === "validation-error") {
          setListError(result.fieldErrors.note ?? result.message);
        } else {
          setListError(result.message);
        }
      } catch {
        setListError(
          "Sorry — we could not reach the server. Please check your connection and try again.",
        );
      }
      refreshSaved();
    },
    [refreshSaved],
  );

  const savedResourceIds = new Set(savedItems.map((item) => item.resourceId));

  return (
    <>
      {failed && (
        <p role="alert" className={styles.loadError}>
          Resources could not be loaded. Refresh the page to try again.
        </p>
      )}
      {!failed && resources === null && (
        <p className={styles.loading}>Loading resources...</p>
      )}
      {resources !== null && resources.length === 0 && (
        <p className={styles.empty}>
          No resources yet. Add some from{" "}
          <Link href="/admin/resources" className={styles.adminLink}>
            the admin page
          </Link>
          .
        </p>
      )}
      {resources !== null && resources.length > 0 && (
        <div className={styles.list}>
          {resources.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              onSave={handleSave}
              saved={savedResourceIds.has(resource.id)}
            />
          ))}
        </div>
      )}

      <section className={styles.learningSection}>
        <h2>My Learning List</h2>
        {listError && (
          <p role="alert" className={styles.loadError}>
            {listError}
          </p>
        )}
        <p className={styles.learningIntro}>
          Your personal list, saved on the server for this browser (a cookie
          identifies your list). It will still be here after a refresh.
        </p>
        <MyLearningList
          items={savedItems}
          onRemove={handleRemove}
          onSaveNote={handleSaveNote}
        />
      </section>
    </>
  );
}
