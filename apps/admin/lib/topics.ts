"use client";

import { useEffect, useState } from "react";
import { adminRequest, isRecord } from "./api";

export type TopicOption = { value: string; label: string };

/** Shown until the live list arrives (and kept if it never does): the nine topics the API seeds. */
export const FALLBACK_TOPICS: TopicOption[] = [
  { value: "ui-ux", label: "UI/UX" },
  { value: "brand", label: "Brand" },
  { value: "product", label: "Product" },
  { value: "seo", label: "SEO" },
  { value: "social-media", label: "Social media design" },
  { value: "design-systems", label: "Design systems" },
  { value: "dev-handoff", label: "Dev handoff" },
  { value: "motion", label: "Motion" },
  { value: "research", label: "Research" },
];

/** GET /api/admin/topics answer: `{ topics: [{ slug, name }] }`. Anything else is rejected. */
export function parseTopics(json: unknown): TopicOption[] | undefined {
  if (!isRecord(json) || !Array.isArray(json.topics)) return undefined;
  const out: TopicOption[] = [];
  for (const t of json.topics) {
    if (!isRecord(t) || typeof t.slug !== "string" || typeof t.name !== "string") return undefined;
    out.push({ value: t.slug, label: t.name });
  }
  return out;
}

let cache: TopicOption[] | null = null;
let inflight: Promise<void> | null = null;

/** Call after a topic is added, renamed, merged or deleted in Settings so the dropdowns refetch. */
export function resetTopics(): void {
  cache = null;
}

function load(): Promise<void> {
  inflight ??= adminRequest("GET", "/topics", parseTopics, {})
    .then((res) => {
      if (res.ok && res.data.length > 0) cache = res.data;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** The live topics (slug as value, name as label). Falls back to the seeded nine. */
export function useTopics(): TopicOption[] {
  const [topics, setTopics] = useState<TopicOption[]>(cache ?? FALLBACK_TOPICS);
  useEffect(() => {
    let alive = true;
    if (cache) {
      setTopics(cache);
      return;
    }
    load().then(() => {
      if (alive && cache) setTopics(cache);
    });
    return () => {
      alive = false;
    };
  }, []);
  return topics;
}

/** The topic names, for the screens that store the display name (resources and paths). */
export const useTopicNames = (): string[] => useTopics().map((t) => t.label);
