export interface Resource {
  name: string;
  by: string;
  kind: string;
  area?: string;
  status?: string;
  stage?: string;
  where?: string;
  country?: string;
  sector?: string;
  via?: string;
  who?: string;
  value?: string;
  what: string;
  url: string;
  source?: string;
  opens?: string;
  closes?: string;
  eligibility?: string[];
  steps?: string[];
  workarounds?: string[];
}

export interface Roadmap {
  id: string;
  title: string;
  level: string;
  weeks: number;
  outcome: string;
  stages: {
    title: string;
    weeks: string;
    goal: string;
    topics: string[];
    resources: { title: string; by: string; url: string; kind: string }[];
    build: string;
  }[];
}

export interface ResourceCatalog {
  programs: Resource[];
  students: Resource[];
  research: Resource[];
  roadmaps: Roadmap[];
}

export const founderCategories: [string, string][] = [
  ["all", "All"],
  ["deadlines", "Deadlines"],
  ["Scheme", "Government schemes"],
  ["Incubator", "Incubators"],
  ["Credits", "Credits & perks"],
  ["Accelerator", "Accelerators"],
  ["Funding", "Angels & VCs"],
  ["Grant", "Grants & prizes"],
  ["Directory", "Directories"],
];

export const studentCategories: [string, string][] = [
  ["all", "All students"],
  ["CampusAmbassador", "Campus ambassadors"],
  ["StudentPack", "Student benefits & packs"],
  ["Scholarship", "Scholarships"],
  ["Fellowship", "Fellowships"],
  ["OpenSource", "Open source"],
  ["Conference", "Conferences"],
  ["Credits", "Tools & credits"],
  ["Hackathon", "Hackathons"],
  ["Grant", "Grants"],
  ["Learn", "Learn"],
  ["roadmaps", "Roadmaps"],
  ["deadlines", "Deadlines"],
];

export const researchCategories: [string, string][] = [
  ["all", "All research"],
  ["International", "General programs"],
  ["India", "India only"],
];

export function resourceStatus(resource: Resource, today: string): string {
  if (resource.closes && resource.closes < today) return "Closed";
  if (resource.opens && resource.opens > today) return "Upcoming";
  return resource.status || "Check official page";
}

const indianLocations = new Set([
  "India",
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
]);

export function resourceCountry(resource: Resource): string {
  if (resource.country) return resource.country;
  if (indianLocations.has(resource.where || "")) return "India";
  if (resource.where === "US") return "United States";
  return resource.where || "Not specified";
}

export type ResourceFilters = {
  category?: string;
  q?: string;
  where?: string;
  country?: string;
  status?: string;
  stage?: string;
  area?: string;
  who?: string;
};

export function filterResources(items: Resource[], filters: ResourceFilters, today: string) {
  const words = (filters.q || "").toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return items
    .filter((p) => {
      const text = [
        p.name,
        p.by,
        p.what,
        p.kind,
        p.area,
        p.value,
        p.where,
        resourceCountry(p),
        p.sector,
        p.who,
        p.stage,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();
      return (
        (!filters.category ||
          filters.category === "all" ||
          (filters.category === "deadlines"
            ? Boolean(p.closes || p.opens)
            : p.kind === filters.category)) &&
        words.every((word) => text.includes(word)) &&
        (!filters.where || p.where === filters.where) &&
        (!filters.country || resourceCountry(p) === filters.country) &&
        (!filters.stage || p.stage === filters.stage) &&
        (!filters.area || p.area === filters.area) &&
        (!filters.who || p.who === filters.who) &&
        (!filters.status || resourceStatus(p, today) === filters.status)
      );
    })
    .sort((a, b) =>
      filters.category === "deadlines"
        ? (a.closes || a.opens || "").localeCompare(b.closes || b.opens || "")
        : Number(resourceStatus(a, today) !== "Open") - Number(resourceStatus(b, today) !== "Open"),
    );
}

export function categoryCounts(
  items: Resource[],
  categories: readonly (readonly [string, string])[],
  filters: ResourceFilters,
  today: string,
) {
  const counts = new Map<string, number>();
  for (const [id] of categories) {
    counts.set(id, filterResources(items, { ...filters, category: id }, today).length);
  }
  return counts;
}

export function optionCounts(
  items: Resource[],
  filters: ResourceFilters,
  key: "where" | "country" | "status" | "stage" | "area" | "who",
  today: string,
) {
  const without: ResourceFilters = { ...filters };
  delete without[key];
  const counts = new Map<string, number>();
  for (const item of items) {
    const value =
      key === "status"
        ? resourceStatus(item, today)
        : key === "country"
          ? resourceCountry(item)
          : item[key] || "";
    if (!value || filterResources([item], without, today).length === 0) continue;
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  return counts;
}

export function safeResourceUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : undefined;
}

export function calendarUrl(p: Resource) {
  const day = p.closes || p.opens;
  if (!day) return undefined;
  const date = day.replaceAll("-", "");
  const end = new Date(`${day}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  const endDate = end.toISOString().slice(0, 10).replaceAll("-", "");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: p.name,
    dates: `${date}/${endDate}`,
    details: `Application window. Confirm dates on the official page: ${p.url}`,
  })}`;
}
