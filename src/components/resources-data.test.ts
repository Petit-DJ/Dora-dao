import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  studentCategories,
  categoryCounts,
  filterResources,
  founderCategories,
  researchCategories,
  optionCounts,
  resourceCountry,
  resourceStatus,
  safeResourceUrl,
  calendarUrl,
  type Resource,
  type ResourceCatalog,
} from "./resources-data";

const catalog = JSON.parse(
  readFileSync("public/resources/catalog.json", "utf8"),
) as ResourceCatalog;

const sample: Resource = {
  name: "Student cloud grant",
  by: "Cloud company",
  kind: "Grant",
  what: "Build a prototype",
  url: "https://example.com",
  where: "India",
  status: "Open",
  closes: "2026-12-31",
};

describe("DoraDAO Resources", () => {
  it("labels Indian states under India while preserving overseas and global coverage", () => {
    expect(resourceCountry({ ...sample, where: "Maharashtra" })).toBe("India");
    expect(resourceCountry({ ...sample, where: "Delhi" })).toBe("India");
    expect(resourceCountry({ ...sample, where: "Global" })).toBe("Global");
    expect(resourceCountry({ ...sample, where: "US" })).toBe("United States");
    expect(resourceCountry({ ...sample, where: "Chile" })).toBe("Chile");
    expect(resourceCountry({ ...sample, where: "Europe" })).toBe("Europe");
  });

  it("filters and counts India across national and state-specific opportunities", () => {
    const india = filterResources(catalog.programs, { country: "India" }, "2026-12-12");
    expect(india).toHaveLength(788);
    expect(optionCounts(catalog.programs, {}, "country", "2026-12-12").get("India")).toBe(788);
    expect(
      filterResources(
        [{ ...sample, where: "Gujarat" }],
        { q: "India", country: "India" },
        "2026-12-12",
      ),
    ).toHaveLength(1);
    expect(filterResources([sample], { country: "Global" }, "2026-12-12")).toHaveLength(0);
  });

  it("preserves all founder and student resources and roadmaps", () => {
    expect(catalog.programs).toHaveLength(963);
    expect(catalog.students).toHaveLength(197);
    expect(catalog.students.filter((p) => p.source !== "a-to-z-students")).toHaveLength(85);
    expect(catalog.roadmaps).toHaveLength(12);
    expect(catalog.programs.every((p) => p.name && p.url)).toBe(true);
  });

  it("imports all 112 A-to-Z student listings with exact category counts and safe links", () => {
    const imported = catalog.students.filter((p) => p.source === "a-to-z-students");
    const counts = categoryCounts(catalog.students, studentCategories, {}, "2026-12-13");
    expect(imported).toHaveLength(112);
    expect(counts.get("all")).toBe(197);
    expect(counts.get("CampusAmbassador")).toBe(18);
    expect(counts.get("StudentPack")).toBe(17);
    expect(counts.get("Scholarship")).toBe(16);
    expect(counts.get("Fellowship")).toBe(23);
    expect(counts.get("OpenSource")).toBe(25);
    expect(counts.get("Conference")).toBe(40);
    expect(imported.filter((p) => p.name === "Codechef Campus Ambassador")).toHaveLength(2);
    expect(imported.filter((p) => !p.url)).toHaveLength(5);
    expect(
      imported.every((p) => p.name && p.by && p.what && (!p.url || safeResourceUrl(p.url))),
    ).toBe(true);
    expect(imported.find((p) => p.name === "Big Data Analytics Tokyo")?.url).toBe(
      "https://www.bigdatacon.jp",
    );
  });

  it("imports all 64 research programs with working link formats and source categories", () => {
    expect(catalog.research).toHaveLength(64);
    expect(new Set(catalog.research.map((p) => p.name)).size).toBe(64);
    expect(catalog.research.every((p) => p.name && p.by && p.what && safeResourceUrl(p.url))).toBe(
      true,
    );
    expect(
      categoryCounts(catalog.research, researchCategories, {}, "2026-12-13").get("International"),
    ).toBe(37);
    expect(
      categoryCounts(catalog.research, researchCategories, {}, "2026-12-13").get("India"),
    ).toBe(27);
    expect(filterResources(catalog.research, { country: "India" }, "2026-12-13")).toHaveLength(28);
    expect(catalog.research.find((p) => p.name.startsWith("Amgen Scholars"))?.url).toBe(
      "https://amgenscholars.com/asia-program",
    );
  });

  it("keeps audience datasets separate and filters by category", () => {
    const result = filterResources(catalog.students, { category: "Hackathon" }, "2026-12-12");
    expect(result.length).toBe(13);
    expect(result.every((p) => p.kind === "Hackathon")).toBe(true);
  });

  it("combines text, location and application status filters", () => {
    expect(
      filterResources(
        [sample],
        { q: "student prototype", where: "India", status: "Open" },
        "2026-12-12",
      ),
    ).toEqual([sample]);
    expect(filterResources([sample], { where: "Global" }, "2026-12-12")).toEqual([]);
  });

  it("never labels expired or future application windows open", () => {
    expect(resourceStatus(sample, "2027-01-01")).toBe("Closed");
    expect(resourceStatus({ ...sample, opens: "2026-12-20" }, "2026-12-12")).toBe("Upcoming");
    expect(resourceStatus(sample, "2026-12-31")).toBe("Open");
  });

  it("deadlines includes only dated entries ordered by date", () => {
    const { closes: _, ...undated } = sample;
    expect(
      filterResources(
        [{ ...undated, name: "Undated" }, sample],
        { category: "deadlines" },
        "2026-12-12",
      ),
    ).toEqual([sample]);
  });

  it("allows only http official links and generates dated calendar links", () => {
    expect(safeResourceUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeResourceUrl(sample.url)).toBe(sample.url);
    expect(calendarUrl(sample)).toContain("20261231%2F20270101");
  });

  it("shows how many opportunities sit in each segment", () => {
    const counts = categoryCounts(catalog.programs, founderCategories, {}, "2026-12-12");
    expect(counts.get("all")).toBe(963);
    expect(counts.get("Scheme")).toBe(532);
    expect(counts.get("Incubator")).toBe(144);
    expect(counts.get("deadlines")).toBe(15);
    expect(
      categoryCounts(catalog.students, studentCategories, {}, "2026-12-12").get("Hackathon"),
    ).toBe(13);
  });

  it("narrows segment counts with the search text and other filters", () => {
    const counts = categoryCounts(
      catalog.students,
      studentCategories,
      { q: "cloud" },
      "2026-12-12",
    );
    expect(counts.get("all")).toBeLessThan(197);
    expect(counts.get("all")).toBe(
      filterResources(catalog.students, { q: "cloud" }, "2026-12-12").length,
    );
    expect(counts.get("Credits")).toBe(
      filterResources(catalog.students, { q: "cloud", category: "Credits" }, "2026-12-12").length,
    );
  });

  it("counts each filter choice so options never lead to an empty list", () => {
    const status = optionCounts(catalog.students, {}, "status", "2026-12-12");
    expect(status.get("Open")).toBe(63);
    expect(status.get("Upcoming")).toBe(1);
    const where = optionCounts(catalog.programs, { category: "Grant" }, "where", "2026-12-12");
    expect(where.get("Global")).toBe(
      filterResources(catalog.programs, { category: "Grant", where: "Global" }, "2026-12-12")
        .length,
    );
    expect([...where.values()].every((n) => n > 0)).toBe(true);
    expect(
      optionCounts(
        catalog.programs,
        { category: "Grant", where: "Global" },
        "where",
        "2026-12-12",
      ).get("Global"),
    ).toBe(where.get("Global"));
  });
});
