/**
 * Parsers for GET /api/admin/dashboard and /api/admin/metrics/* (packages/backend/ADMIN-PEOPLE.md).
 * They turn the API's raw figures into the shapes the screens draw. A wrong shape gives undefined
 * (the client reports invalid_response).
 */
import { isRecord } from "../api";
import { ADMIN_ROUTES } from "../nav/routes";
import type {
  ActivityItem,
  AtRiskLearner,
  AttentionItem,
  Dashboard,
  EmailRow,
  EmailsMetrics,
  LabelCount,
  LearnersMetrics,
  LibraryMetrics,
  PathDetail,
  PathRow,
  PathsMetrics,
  QueueItem,
  QueueKind,
  Series,
  Stat,
  StatUnit,
  SupportMetrics,
  TopItem,
} from "./types";

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const numOrNull = (v: unknown): number | null => num(v) ?? null;

/** Maps every item; undefined (whole list rejected) if any item is malformed. */
function list<T>(value: unknown, item: (v: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: T[] = [];
  for (const v of value) {
    const parsed = item(v);
    if (parsed === undefined) return undefined;
    out.push(parsed);
  }
  return out;
}

/** "html-basics" becomes "Html basics" (the catalogue is not in the API, so ids stand in for titles). */
export function humanise(id: string): string {
  const text = id.replace(/[-_]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : id;
}

type Meta = {
  label: string;
  unit: StatUnit;
  better: Stat["better"];
  compare?: Stat["compare"];
  /** Hours from the API are shown as minutes. */
  scale?: number;
};
const COUNT = { unit: "count", better: "up" } as const;
const DOWN = { unit: "count", better: "down" } as const;
const PCT = { unit: "percent", better: "up", compare: "absolute" } as const;
const REPLY = { unit: "minutes", better: "down", scale: 60 } as const;

/** Label, unit and direction of every figure the API sends. */
const STAT_META: Record<string, Meta> = {
  new_learners: { label: "New learners", ...COUNT },
  weekly_active: { label: "Weekly active", ...COUNT },
  path_completions: { label: "Path completions", ...COUNT },
  open_requests: { label: "Open help requests", ...DOWN },
  live_resources: { label: "Live resources", ...COUNT },
  paths_live: { label: "Paths live", ...COUNT },
  submissions_waiting: { label: "Submissions waiting", ...DOWN },
  broken_links: { label: "Broken links", ...DOWN },
  avg_first_reply_hours: { label: "Avg. first reply", ...REPLY },
  resolved: { label: "Resolved", ...COUNT },
  unconfirmed_accounts: { label: "Unconfirmed accounts", ...DOWN },
  weeklyActive: { label: "Weekly active learners", ...COUNT },
  monthlyActive: { label: "Monthly active learners", ...COUNT },
  returningLearnersPct: { label: "Returning learners", ...PCT },
  lessonsPerLearner: { label: "Lessons per learner", unit: "decimal", better: "up" },
  started: { label: "Started", ...COUNT },
  completed: { label: "Completed", ...COUNT },
  completionRatePct: { label: "Completion rate", ...PCT },
  avgHoursToFinish: { label: "Avg. time to finish", ...REPLY },
  inviteAcceptancePct: { label: "Invite acceptance", ...PCT },
  mailingListJoins: { label: "Mailing list joins", ...COUNT },
  unsubscribes: { label: "Unsubscribes", ...DOWN },
  requestsOpened: { label: "Requests opened", unit: "count", better: "neutral" },
  avgFirstReplyHours: { label: "Avg. first reply", ...REPLY },
  repliedWithinTargetPct: { label: "Replied within target", ...PCT },
};

/** One API figure ({ value, previous }) as a Stat. undefined when it is not a figure. */
function statFrom(key: string, v: unknown): Stat | undefined {
  if (!isRecord(v)) return undefined;
  const meta = STAT_META[key] ?? { label: key, ...COUNT };
  const value = v.value === null ? null : num(v.value);
  if (value === undefined) return undefined;
  const scale = (n: number | null) =>
    n === null ? null : Math.round(n * (meta.scale ?? 1) * 10) / 10;
  return {
    key,
    label: meta.label,
    value: scale(value),
    previous: scale(numOrNull(v.previous)),
    unit: meta.unit,
    better: meta.better,
    compare: meta.compare ?? "relative",
  };
}

/** Dashboard stats arrive as an array of { key, label, value, previous }. */
export function parseStat(v: unknown): Stat | undefined {
  if (!isRecord(v) || typeof v.key !== "string") return undefined;
  const stat = statFrom(v.key, v);
  const label = str(v.label);
  return stat && label && !STAT_META[v.key] ? { ...stat, label } : stat;
}

/** Metrics stats arrive as an object of figures; ones the platform does not record are left out. */
function statsFrom(obj: unknown, keys: string[]): Stat[] | undefined {
  if (!isRecord(obj)) return undefined;
  const out: Stat[] = [];
  for (const key of keys) {
    const raw = obj[key];
    if (isRecord(raw) && raw.available === false) continue;
    const s = statFrom(key, raw);
    if (!s) return undefined;
    out.push(s);
  }
  return out;
}

const DAY_MS = 86_400_000;

type Range = { key: string; buckets: string[] };

/** Bucket start times as axis labels: hours for one day, dates otherwise. */
export function bucketLabels(buckets: string[], rangeKey: string): string[] {
  return buckets.map((b) => {
    const d = new Date(b);
    if (Number.isNaN(d.getTime())) return b;
    if (rangeKey === "today") return `${String(d.getHours()).padStart(2, "0")}:00`;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  });
}

function rangeInfo(json: Record<string, unknown>): Range | undefined {
  const r = json.range;
  if (!isRecord(r)) return undefined;
  const buckets = Array.isArray(r.buckets) ? r.buckets.filter((b) => typeof b === "string") : [];
  return { key: str(r.key) ?? "7d", buckets };
}

function seriesOf(title: string, v: unknown, range: Range | undefined): Series | null | undefined {
  if (v === undefined || v === null) return null;
  if (!isRecord(v)) return undefined;
  const current = list(v.current, num);
  const previous = list(v.previous, num);
  if (!current || !previous || current.length !== previous.length) return undefined;
  const labels =
    range && range.buckets.length === current.length
      ? bucketLabels(range.buckets, range.key)
      : current.map((_, i) => String(i + 1));
  return { title, labels, current, previous };
}

const QUEUE_KINDS: QueueKind[] = ["submission", "broken_link", "help_request", "profile_report"];

function waiting(createdAt: string, now: number): string {
  const days = Math.floor((now - Date.parse(createdAt)) / DAY_MS);
  if (!(days > 0)) return "waiting today";
  return `waiting ${days} ${days === 1 ? "day" : "days"}`;
}

function parseQueueItem(v: unknown, now: number): QueueItem | undefined {
  if (!isRecord(v)) return undefined;
  const id = str(v.id);
  const title = str(v.title);
  const createdAt = str(v.createdAt);
  const kind = QUEUE_KINDS.find((k) => k === v.kind);
  if (!id || title === undefined || !createdAt || !kind) return undefined;
  const lead = kind === "submission" ? "Submission" : (str(v.meta) ?? "Help request");
  const href =
    kind === "submission"
      ? ADMIN_ROUTES.submissionDetail(id)
      : `${ADMIN_ROUTES.support}?id=${encodeURIComponent(id)}`;
  return {
    id,
    kind,
    title,
    meta: `${lead} · ${waiting(createdAt, now)}`,
    overTarget: v.overdue === true,
    href,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function parseAttention(v: unknown): AttentionItem | undefined {
  if (!isRecord(v)) return undefined;
  const key = str(v.key);
  const count = num(v.count);
  if (!key || count === undefined) return undefined;
  if (key === "submissions_over_5_days") {
    return {
      id: key,
      text: `${plural(count, "submission has", "submissions have")} waited more than 5 days.`,
      linkLabel: "Review",
      href: ADMIN_ROUTES.review,
    };
  }
  if (key === "requests_overdue") {
    return {
      id: key,
      text: `${plural(count, "help request is", "help requests are")} past the reply target.`,
      linkLabel: "Open inbox",
      href: `${ADMIN_ROUTES.support}?overdue=1`,
    };
  }
  return undefined;
}

function parseActivity(v: unknown): ActivityItem | undefined {
  if (!isRecord(v)) return undefined;
  const id = v.id;
  const at = str(v.at);
  const label = str(v.label) ?? str(v.action);
  const actor = isRecord(v.actor) ? str(v.actor.name) : undefined;
  if ((typeof id !== "string" && typeof id !== "number") || !at || !label || actor === undefined) {
    return undefined;
  }
  return {
    id: String(id),
    actor,
    action: label.charAt(0).toLowerCase() + label.slice(1),
    detail: "",
    at,
    href: ADMIN_ROUTES.audit,
  };
}

const since = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function parseAtRisk(v: unknown): AtRiskLearner | undefined {
  if (!isRecord(v)) return undefined;
  const id = str(v.userId);
  const name = str(v.name);
  const last = str(v.lastActivityAt);
  if (!id || name === undefined || !last) return undefined;
  const path =
    str(v.pathTitle) ?? (str(v.pathSlug) ? humanise(str(v.pathSlug) as string) : undefined);
  return {
    id,
    name,
    reason: `Quiet since ${since(last)}${path ? ` on ${path}` : ""}`,
    href: ADMIN_ROUTES.userDetail(id),
  };
}

function parseNeedsHelp(v: unknown): AtRiskLearner | undefined {
  if (!isRecord(v)) return undefined;
  const id = str(v.userId);
  const name = str(v.email) ?? str(v.name);
  if (!id || name === undefined) return undefined;
  const at = str(v.since);
  return {
    id,
    name,
    reason: at ? `Email not confirmed since ${since(at)}` : "Email not confirmed",
    href: ADMIN_ROUTES.userDetail(id),
  };
}

export function parseDashboard(json: unknown, now = Date.now()): Dashboard | undefined {
  if (!isRecord(json)) return undefined;
  const variant = json.variant === "curator" || json.variant === "support" ? json.variant : "admin";
  const range = rangeInfo(json);
  const attention = list(json.attention ?? [], parseAttention);
  const stats = list(json.stats, parseStat);
  const queue = list(json.queue ?? [], (q) => parseQueueItem(q, now));
  if (!attention || !stats || !queue) return undefined;

  const raw = isRecord(json.series) ? json.series : {};
  const series =
    variant === "support"
      ? seriesOf("Requests opened", raw.opened, range)
      : variant === "curator"
        ? seriesOf("Learner activity", raw.active, range)
        : seriesOf("Active learners", raw.active, range);
  if (series === undefined) return undefined;

  let recentActivity: ActivityItem[] | null = null;
  if (variant === "admin") {
    const a = list(json.recentActivity ?? [], parseActivity);
    if (!a) return undefined;
    recentActivity = a;
  }
  let atRisk: AtRiskLearner[] | null = null;
  if (variant !== "curator") {
    const a =
      variant === "support"
        ? list(json.accountsNeedHelp ?? [], parseNeedsHelp)
        : list(json.atRisk ?? [], parseAtRisk);
    if (!a) return undefined;
    atRisk = a;
  }
  const queueTitle =
    variant === "curator" ? "Your queue" : variant === "support" ? "Help requests" : "Queues";
  return {
    variant,
    firstName: null,
    headline: null,
    firstTime: json.empty === true,
    attention,
    stats,
    series,
    queueTitle,
    queue,
    // Learner searches are not recorded yet (the API says available: false), so the panel is left out.
    noResultSearches: null,
    recentActivity,
    atRisk,
  };
}

const FUNNEL_LABEL: Record<string, string> = {
  invited: "Invited",
  created_account: "Created account",
  confirmed_email: "Confirmed email",
  finished_onboarding: "Finished onboarding",
};

export function parseLearners(json: unknown): LearnersMetrics | undefined {
  if (!isRecord(json)) return undefined;
  const stats = statsFrom(json.stats, [
    "weeklyActive",
    "monthlyActive",
    "returningLearnersPct",
    "lessonsPerLearner",
  ]);
  const funnel = list(json.funnel, (v): LabelCount | undefined => {
    if (!isRecord(v)) return undefined;
    const key = str(v.key);
    const count = num(v.value);
    return key && count !== undefined
      ? { label: FUNNEL_LABEL[key] ?? humanise(key), count }
      : undefined;
  });
  const weekly = isRecord(json.series)
    ? seriesOf(str(json.series.title) ?? "Weekly active learners", json.series, rangeInfo(json))
    : null;
  if (!stats || !funnel || weekly === undefined) return undefined;
  return { stats, funnel, weekly };
}

function parsePathRow(v: unknown): PathRow | undefined {
  if (!isRecord(v)) return undefined;
  const slug = str(v.slug);
  const started = isRecord(v.started) ? num(v.started.value) : undefined;
  if (!slug || started === undefined) return undefined;
  const rate = isRecord(v.completionRatePct) ? numOrNull(v.completionRatePct.value) : null;
  const hours = isRecord(v.avgHoursToFinish) ? numOrNull(v.avgHoursToFinish.value) : null;
  const drop = isRecord(v.dropOffLesson) ? v.dropOffLesson : null;
  const lessonId = drop ? str(drop.lessonId) : undefined;
  const dropTitle = drop ? str(drop.title) : undefined;
  return {
    id: slug,
    title: str(v.title) ?? humanise(slug),
    lessons: 0,
    started,
    completionRate: rate,
    avgMinutes: hours === null ? null : Math.round(hours * 60),
    dropLesson: dropTitle ?? (lessonId ? humanise(lessonId) : null),
    dropLearners: drop ? numOrNull(drop.learners) : null,
  };
}

export function parsePaths(json: unknown): PathsMetrics | undefined {
  if (!isRecord(json)) return undefined;
  const rows = list(json.paths, parsePathRow);
  return rows ? { rows } : undefined;
}

export function parsePathDetail(json: unknown): PathDetail | undefined {
  if (!isRecord(json)) return undefined;
  const slug = str(json.slug);
  const stats = statsFrom(json.stats, [
    "started",
    "completed",
    "completionRatePct",
    "avgHoursToFinish",
  ]);
  const steps = list(json.lessons, (s) => {
    if (!isRecord(s)) return undefined;
    const number = num(s.index);
    const count = num(s.learners);
    const id = str(s.lessonId);
    return number !== undefined && count !== undefined
      ? { number, title: str(s.title) ?? (id ? humanise(id) : ""), count }
      : undefined;
  });
  if (!slug || !stats || !steps) return undefined;
  const d = json.biggestDrop;
  let biggestDrop: PathDetail["biggestDrop"] = null;
  if (isRecord(d)) {
    const lesson = num(d.afterLessonIndex);
    const pct = num(d.dropPct);
    if (lesson === undefined || pct === undefined) return undefined;
    biggestDrop = { lesson, pct, note: null };
  }
  return {
    id: slug,
    title: str(json.title) ?? humanise(slug),
    lessons: steps.length,
    level: "",
    stats,
    steps,
    biggestDrop,
  };
}

/** { available: false, items: [] } means "not recorded yet", which the screen words differently. */
const recorded = (v: unknown): boolean => !(isRecord(v) && v.available === false);

export function parseLibrary(json: unknown): LibraryMetrics | undefined {
  if (!isRecord(json)) return undefined;
  const mostSaved = list(json.mostSaved, (v): TopItem | undefined => {
    if (!isRecord(v)) return undefined;
    const id = str(v.resourceId);
    const count = num(v.saves);
    return id && count !== undefined ? { id, title: str(v.title) ?? id, count } : undefined;
  });
  if (!mostSaved) return undefined;
  return {
    openedRecorded: recorded(json.mostOpened),
    searchesRecorded: recorded(json.noResultSearches),
    mostOpened: [],
    mostSaved,
    noResults: [],
  };
}

const emailRow = (v: unknown): EmailRow | undefined => {
  if (!isRecord(v)) return undefined;
  const type = str(v.type);
  const sent = num(v.sent);
  if (type === undefined || sent === undefined) return undefined;
  const dropped = num(v.dropped) ?? 0;
  return {
    template: humanise(type),
    sent,
    openedRate: null,
    clickedRate: null,
    result: dropped > 0 ? `${dropped} not sent` : "All sent",
  };
};

export function parseEmails(json: unknown): EmailsMetrics | undefined {
  if (!isRecord(json)) return undefined;
  const stats = statsFrom(json.stats, ["inviteAcceptancePct", "mailingListJoins", "unsubscribes"]);
  const rows = list(json.templates, emailRow);
  return stats && rows ? { stats, rows } : undefined;
}

const countRow = (v: unknown): LabelCount | undefined => {
  if (!isRecord(v)) return undefined;
  const label = str(v.category);
  const count = num(v.count);
  return label !== undefined && count !== undefined ? { label, count } : undefined;
};

export function parseSupport(json: unknown): SupportMetrics | undefined {
  if (!isRecord(json)) return undefined;
  const stats = statsFrom(json.stats, [
    "requestsOpened",
    "avgFirstReplyHours",
    "repliedWithinTargetPct",
    "resolved",
  ]);
  const byTopic = list(json.requestsByTopic, countRow);
  const problems = list(json.problemReportsByType, countRow);
  return stats && byTopic && problems ? { stats, byTopic, problems } : undefined;
}
