import { describe, expect, it } from "vitest";
import { addMonths, monthGrid, shiftDay } from "./calendar";
import { linePath, niceScale, xAt } from "./chart-math";
import { computeDelta, formatMinutes, formatStatValue, lastSearched, relativeTime } from "./format";
import {
  parseDashboard,
  parseEmails,
  parseLearners,
  parseLibrary,
  parsePathDetail,
  parsePaths,
  parseStat,
  parseSupport,
} from "./parse";
import {
  parseRangeSearch,
  previousLabel,
  rangeLabel,
  rangeQuery,
  validateCustomRange,
} from "./range";
import type { Stat } from "./types";

const stat = (over: Partial<Stat>): Stat => ({
  key: "k",
  label: "L",
  value: 10,
  previous: 5,
  unit: "count",
  better: "up",
  compare: "relative",
  ...over,
});

describe("range", () => {
  it("builds the query and labels", () => {
    expect(rangeQuery({ key: "30d" })).toBe("range=30d");
    expect(rangeQuery({ key: "custom", from: "2026-10-01", to: "2026-10-12" })).toBe(
      "range=custom&from=2026-10-01&to=2026-10-12",
    );
    expect(rangeLabel({ key: "custom", from: "2026-10-01", to: "2026-10-12" })).toBe(
      "1 Oct – 12 Oct",
    );
    expect(previousLabel({ key: "custom", from: "2026-10-01", to: "2026-10-12" })).toBe(
      "previous 12 days",
    );
    expect(previousLabel({ key: "today" })).toBe("previous day");
  });
  it("parses the address bar and falls back", () => {
    expect(parseRangeSearch("?range=90d")).toEqual({ key: "90d" });
    expect(parseRangeSearch("?range=custom&from=2026-10-12&to=2026-10-01")).toEqual({ key: "7d" });
    expect(parseRangeSearch("?range=nope")).toEqual({ key: "7d" });
  });
  it("validates custom ranges", () => {
    expect(validateCustomRange("2026-10-01", "2026-10-12", "2026-11-11")).toBeNull();
    expect(validateCustomRange("2026-10-12", "2026-10-01", "2026-11-11")).toMatch(/on or after/);
    expect(validateCustomRange("2026-10-01", "2026-12-01", "2026-11-11")).toMatch(/future/);
    expect(validateCustomRange("2024-01-01", "2026-01-01", "2026-11-11")).toMatch(/year/);
    expect(validateCustomRange("", "", "2026-11-11")).toMatch(/Pick/);
  });
});

describe("calendar", () => {
  it("lays out a Monday-first month", () => {
    const rows = monthGrid({ year: 2026, month: 10 }); // Nov 2026 starts on Sunday
    expect(rows[0]?.indexOf("2026-11-01")).toBe(6);
    expect(rows.every((r) => r.length === 7)).toBe(true);
    expect(rows.flat().filter(Boolean)).toHaveLength(30);
  });
  it("moves months and days across boundaries", () => {
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("format", () => {
  it("formats durations", () => {
    expect(formatMinutes(580)).toBe("9h 40m");
    expect(formatMinutes(665)).toBe("11h 05m");
    expect(formatMinutes(540)).toBe("9h");
    expect(formatMinutes(-20)).toBe("20m");
    expect(formatStatValue({ value: 46, unit: "percent" })).toBe("46%");
    expect(formatStatValue({ value: 1284, unit: "count" })).toBe("1,284");
  });
  it("computes deltas with tone", () => {
    expect(computeDelta(stat({ value: 112, previous: 100 }))).toMatchObject({
      text: "+12%",
      tone: "good",
    });
    expect(
      computeDelta(stat({ value: 5, previous: 7, compare: "absolute", better: "down" })),
    ).toMatchObject({
      text: "−2",
      tone: "good",
    });
    expect(
      computeDelta(stat({ value: 12, previous: 9, compare: "absolute", better: "down" })),
    ).toMatchObject({
      text: "+3",
      tone: "bad",
    });
    expect(
      computeDelta(stat({ value: 71, previous: 66, unit: "percent", compare: "absolute" })),
    ).toMatchObject({ text: "+5 pts", tone: "good" });
    expect(
      computeDelta(
        stat({ value: 560, previous: 580, unit: "minutes", compare: "absolute", better: "down" }),
      ),
    ).toMatchObject({ text: "−20m", tone: "good" });
    expect(computeDelta(stat({ previous: null }))).toBeUndefined();
    expect(computeDelta(stat({ value: 3, previous: 0 }))?.text).toBe("New");
    expect(computeDelta(stat({ value: 3, previous: 3 }))).toMatchObject({
      text: "0%",
      tone: "neutral",
    });
  });
  it("words times", () => {
    const now = Date.parse("2026-11-11T12:00:00Z");
    expect(relativeTime("2026-11-11T11:50:00Z", now)).toBe("10m ago");
    expect(relativeTime("2026-11-10T09:00:00Z", now)).toBe("yesterday");
    expect(lastSearched(null)).toBe("—");
    expect(lastSearched("2026-11-11T10:12:00", new Date("2026-11-11T15:00:00"))).toBe(
      "Today, 10:12",
    );
    expect(lastSearched("2026-11-10T10:12:00", new Date("2026-11-11T15:00:00"))).toBe("Yesterday");
  });
});

describe("chart math", () => {
  it("picks round ticks", () => {
    expect(niceScale(3906).ticks).toEqual([0, 1000, 2000, 3000, 4000]);
    expect(niceScale(0).max).toBe(1);
    expect(niceScale(7).max).toBe(8);
  });
  it("breaks lines at gaps", () => {
    expect(linePath([{ x: 0, y: 1 }, null, { x: 2, y: 3 }, { x: 3, y: 4 }])).toBe(
      "M0.0 1.0M2.0 3.0L3.0 4.0",
    );
    expect(xAt(0, 1, 0, 100)).toBe(50);
    expect(xAt(3, 7, 0, 60)).toBe(30);
  });
});

describe("parsers (real API shapes)", () => {
  const now = Date.parse("2026-11-11T12:00:00Z");
  const range = {
    key: "7d",
    buckets: Array.from({ length: 7 }, (_, n) => `2026-11-0${n + 4}T00:00:00.000Z`),
  };
  it("maps a curator dashboard", () => {
    const d = parseDashboard(
      {
        variant: "curator",
        range,
        empty: false,
        attention: [{ key: "submissions_over_5_days", count: 2, href: "/review" }],
        stats: [
          { key: "live_resources", label: "Live resources", value: 4, previous: null },
          { key: "broken_links", label: "Broken links", value: null, previous: null },
        ],
        series: {
          title: "x",
          active: { current: [1, 2, 3, 4, 5, 6, 7], previous: [0, 0, 0, 0, 0, 0, 0] },
        },
        queue: [
          {
            id: "s1",
            kind: "submission",
            title: "T",
            meta: null,
            overdue: true,
            createdAt: "2026-11-05T12:00:00Z",
            href: "/x",
          },
        ],
        noResultSearches: { available: false, items: [] },
        recentActivity: [],
        atRisk: [],
      },
      now,
    );
    expect(d?.variant).toBe("curator");
    expect(d?.queueTitle).toBe("Your queue");
    expect(d?.noResultSearches).toBeNull();
    expect(d?.recentActivity).toBeNull();
    expect(d?.atRisk).toBeNull();
    expect(d?.stats[1]?.value).toBeNull();
    expect(d?.attention[0]?.text).toBe("2 submissions have waited more than 5 days.");
    expect(d?.series?.labels[0]).toBe("4 Nov");
    expect(d?.queue[0]).toMatchObject({
      meta: "Submission · waiting 6 days",
      overTarget: true,
      href: "/review/submission?id=s1",
    });
  });
  it("maps the admin dashboard activity and at-risk learners", () => {
    const d = parseDashboard(
      {
        variant: "admin",
        range,
        empty: true,
        attention: [],
        stats: [
          { key: "avg_first_reply_hours", label: "x", value: 1.5, previous: 2 },
          { key: "weird", label: "Weird", value: 1, previous: null },
        ],
        series: {
          title: "t",
          signups: { current: [0], previous: [0] },
          active: { current: [1, 1, 1, 1, 1, 1, 1], previous: [1, 1, 1, 1, 1, 1, 1] },
        },
        queue: [],
        recentActivity: [
          {
            id: 3,
            at: "2026-11-11T10:00:00Z",
            actor: { id: "a", name: "Ada" },
            action: "admin.role.created",
            label: "Created a role",
            target: null,
          },
        ],
        atRisk: [
          {
            userId: "u1",
            name: "Bo",
            pathSlug: "html-basics",
            lastActivityAt: "2026-10-20T00:00:00Z",
            lessonsDone: 2,
          },
        ],
      },
      now,
    );
    expect(d?.firstTime).toBe(true);
    expect(d?.stats[0]).toMatchObject({ value: 90, previous: 120, unit: "minutes" });
    expect(d?.stats[1]?.label).toBe("Weird");
    expect(d?.recentActivity?.[0]).toMatchObject({
      id: "3",
      actor: "Ada",
      action: "created a role",
    });
    expect(d?.atRisk?.[0]).toMatchObject({ name: "Bo", href: "/users/detail?id=u1" });
  });
  it("rejects wrong shapes", () => {
    expect(parseDashboard(null)).toBeUndefined();
    expect(parseDashboard({ stats: "no" })).toBeUndefined();
    expect(parseStat({ key: "a", label: "A" })).toBeUndefined();
    expect(parsePaths({ paths: [{ slug: "x" }] })).toBeUndefined();
    expect(parseLearners({ stats: {}, funnel: [] })).toBeUndefined();
  });
  it("maps learner and path metrics", () => {
    const m = (value: number | null, previous: number | null = null) => ({
      value,
      previous,
      deltaPct: null,
    });
    const l = parseLearners({
      range,
      stats: {
        weeklyActive: m(3, 2),
        monthlyActive: m(5),
        returningLearnersPct: m(40, 30),
        lessonsPerLearner: m(2.4),
      },
      funnel: [
        { key: "invited", ...m(4) },
        { key: "created_account", ...m(2) },
      ],
      series: {
        title: "Weekly active learners",
        current: [1, 2, 3, 4, 5, 6, 7],
        previous: [0, 0, 0, 0, 0, 0, 0],
      },
    });
    expect(l?.stats.map((x) => x.label)).toEqual([
      "Weekly active learners",
      "Monthly active learners",
      "Returning learners",
      "Lessons per learner",
    ]);
    expect(l?.funnel).toEqual([
      { label: "Invited", count: 4 },
      { label: "Created account", count: 2 },
    ]);
    expect(formatStatValue(l?.stats[3] ?? stat({}))).toBe("2.4");
    const p = parsePaths({
      paths: [
        {
          slug: "html-basics",
          started: m(10),
          completed: m(4),
          completionRatePct: m(40),
          avgHoursToFinish: m(2.5),
          dropOffLesson: { lessonId: "lesson-3", learners: 2 },
        },
      ],
    });
    expect(p?.rows[0]).toMatchObject({
      id: "html-basics",
      title: "Html basics",
      avgMinutes: 150,
      dropLesson: "Lesson 3",
      dropLearners: 2,
    });
    const d = parsePathDetail({
      slug: "html-basics",
      stats: {
        started: m(10),
        completed: m(4),
        completionRatePct: m(40),
        avgHoursToFinish: m(null),
      },
      lessons: [{ index: 1, lessonId: "intro", learners: 10, pct: 100 }],
      biggestDrop: { afterLessonIndex: 1, afterLessonId: "intro", dropPct: 30 },
    });
    expect(d).toMatchObject({
      title: "Html basics",
      lessons: 1,
      biggestDrop: { lesson: 1, pct: 30 },
    });
  });
  it("maps library, emails and support", () => {
    const lib = parseLibrary({
      saves: { value: 1, previous: 0, deltaPct: null },
      mostSaved: [{ resourceId: "r1", saves: 3 }],
      mostOpened: { available: false, items: [] },
      noResultSearches: { available: false, items: [] },
    });
    expect(lib).toMatchObject({ openedRecorded: false, searchesRecorded: false });
    expect(lib?.mostSaved[0]).toMatchObject({ id: "r1", count: 3 });
    const e = parseEmails({
      stats: {
        inviteAcceptancePct: { value: null, previous: null, deltaPct: null },
        mailingListJoins: { value: 2, previous: 1, deltaPct: 100 },
        unsubscribes: { value: 0, previous: 0, deltaPct: null },
        continueLearningReturns: { available: false },
      },
      templates: [{ type: "waitlist-invite", sent: 3, dropped: 1, opened: null, clicked: null }],
    });
    expect(e?.stats).toHaveLength(3);
    expect(e?.rows[0]).toMatchObject({ template: "Waitlist invite", result: "1 not sent" });
    const sp = parseSupport({
      stats: {
        requestsOpened: { value: 1, previous: 0, deltaPct: null },
        avgFirstReplyHours: { value: null, previous: null, deltaPct: null },
        repliedWithinTargetPct: { value: null, previous: null, deltaPct: null },
        resolved: { value: 0, previous: 0, deltaPct: null },
      },
      requestsByTopic: [{ category: "Account", count: 2 }],
      problemReportsByType: [],
    });
    expect(sp?.byTopic).toEqual([{ label: "Account", count: 2 }]);
  });
});
