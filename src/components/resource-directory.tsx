import { getRouteApi } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowUpRight, Search, CalendarDays, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  studentCategories,
  categoryCounts,
  founderCategories,
  researchCategories,
  filterResources,
  optionCounts,
  resourceCountry,
  resourceStatus,
  safeResourceUrl,
  calendarUrl,
  type Resource,
  type ResourceCatalog,
  type Roadmap,
} from "@/components/resources-data";

const api = getRouteApi("/resources");

export function ResourceDirectory() {
  const search = api.useSearch();
  const navigate = api.useNavigate();
  const [open, setOpen] = useState<Resource | null>(null);
  const [road, setRoad] = useState<Roadmap | null>(null);
  const [today] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
  );

  const { data, isPending, isError, refetch } = useQuery<ResourceCatalog>({
    queryKey: ["resource-catalog", "2026-12-13-students"],
    queryFn: async ({ signal }) => {
      const res = await fetch("/resources/catalog.json", { signal });
      if (!res.ok) throw new Error("Resources unavailable");
      return res.json();
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash === "builders" || hash === "students" || hash === "founders" || hash === "research") {
      void navigate({
        search: (prev) => ({
          ...prev,
          audience: hash === "builders" ? "students" : hash,
        }),
        hash: "",
        replace: true,
      });
    }
  }, [navigate]);

  const requestedAudience = search.audience === "builders" ? "students" : search.audience;
  const audience = ["founders", "students", "research"].includes(requestedAudience)
    ? requestedAudience
    : "founders";
  const students = audience === "students";
  const research = audience === "research";
  const categories = research
    ? researchCategories
    : students
      ? studentCategories
      : founderCategories;
  const category = categories.some((c) => c[0] === search.category) ? search.category : "all";

  const update = (key: keyof typeof search, value: string | number) =>
    void navigate({
      search: (prev) => ({
        ...prev,
        [key]: value,
        page: key === "page" ? Number(value) : 1,
      }),
      replace: true,
    });

  if (isPending) return <p role="status">Loading resources...</p>;
  if (isError || !data) {
    return (
      <div role="alert">
        <p>We couldn't load the resources. Please try again.</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  const items = research ? data.research : students ? data.students : data.programs;
  const filtered = filterResources(
    items,
    { ...search, country: search.country || "", category },
    today,
  );
  const page = Math.max(
    1,
    Math.min(Math.ceil(filtered.length / 24) || 1, Math.floor(search.page) || 1),
  );
  const roads = data.roadmaps.filter((r) =>
    [r.title, r.outcome, r.level].join(" ").toLowerCase().includes(search.q.toLowerCase()),
  );
  const counts = categoryCounts(
    items,
    categories,
    { ...search, country: search.country || "", category },
    today,
  );

  const select = (
    key: "where" | "country" | "status" | "stage" | "area" | "who",
    label: string,
  ) => {
    const tally = optionCounts(
      items,
      { ...search, country: search.country || "", category },
      key,
      today,
    );
    return (
      <label className="resource-select" key={key}>
        <span>{label}</span>
        <select
          aria-label={label}
          value={search[key] || ""}
          onChange={(e) =>
            key === "country"
              ? void navigate({
                  search: (prev) => ({
                    ...prev,
                    country: e.target.value,
                    where: "",
                    page: 1,
                  }),
                  replace: true,
                })
              : update(key, e.target.value)
          }
        >
          <option value="">All</option>
          {[...tally.keys()].sort().map((v) => (
            <option key={v} value={v}>
              {v} ({tally.get(v)})
            </option>
          ))}
        </select>
      </label>
    );
  };

  return (
    <>
      <div className="resource-audience" role="group" aria-label="Resource audience">
        {["founders", "students", "research"].map((a) => (
          <Button
            key={a}
            aria-pressed={audience === a}
            variant={audience === a ? "default" : "outline"}
            onClick={() =>
              void navigate({
                search: {
                  audience: a,
                  category: "all",
                  q: "",
                  where: "",
                  country: "",
                  status: "",
                  stage: "",
                  area: "",
                  who: "",
                  page: 1,
                },
              })
            }
          >
            {a === "founders" ? "For founders" : a === "students" ? "For students" : "Research"}
            <span>
              {a === "founders"
                ? data.programs.length
                : a === "students"
                  ? data.students.length
                  : data.research.length}
            </span>
          </Button>
        ))}
        <p>Free to explore. No sign-in needed.</p>
      </div>

      <label className="resource-search">
        <Search aria-hidden="true" />
        <span className="sr-only">Search resources</span>
        <Input
          type="search"
          placeholder="Search for a program, tool, topic or opportunity"
          value={search.q}
          onChange={(e) => update("q", e.target.value)}
        />
      </label>

      <div className="resource-categories" role="group" aria-label="Resource categories">
        {categories.map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={category === id ? "default" : "outline"}
            aria-pressed={category === id}
            onClick={() =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  category: id || "all",
                  page: 1,
                  area: "",
                  stage: "",
                  who: "",
                }),
              })
            }
          >
            {label}
            <span className="resource-count">
              {id === "roadmaps" ? roads.length : counts.get(id) || 0}
            </span>
          </Button>
        ))}
      </div>

      {category !== "roadmaps" && (
        <div className="resource-filters">
          {select("country", "Country or region")}
          {select("where", students || research ? "Location" : "State or location")}
          {select("status", "Application status")}
          {!research && select("area", "Area")}
          {!research &&
            (students ? select("who", "Who it is for") : select("stage", "Startup stage"))}
          <Button
            variant="ghost"
            onClick={() =>
              void navigate({
                search: {
                  audience,
                  category: "all",
                  q: "",
                  where: "",
                  country: "",
                  status: "",
                  stage: "",
                  area: "",
                  who: "",
                  page: 1,
                },
              })
            }
          >
            Reset filters
          </Button>
        </div>
      )}

      <p className="resource-results" role="status">
        {category === "roadmaps"
          ? `${roads.length} learning roadmaps`
          : `${filtered.length} resources found · Showing ${Math.min(page * 24, filtered.length)}`}
      </p>

      {category === "roadmaps" ? (
        <div className="resource-grid">
          {roads.map((r) => (
            <button
              className="resource-card resource-roadmap"
              key={r.id}
              onClick={() => setRoad(r)}
            >
              <span className="resource-tags">
                <BookOpen aria-hidden="true" />
                Learning roadmap<span>{r.weeks} weeks</span>
              </span>
              <h2>{r.title}</h2>
              <p>{r.level}</p>
              <p>{r.outcome}</p>
              <span className="resource-open">
                Explore the path <ArrowUpRight aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="resource-grid">
            {filtered.slice(0, page * 24).map((p, i) => (
              <button className="resource-card" key={`${p.name}-${i}`} onClick={() => setOpen(p)}>
                <span className="resource-tags">
                  <span>{categories.find((c) => c[0] === p.kind)?.[1] || p.kind}</span>
                  <span>{resourceCountry(p)}</span>
                  <span
                    className={resourceStatus(p, today) === "Open" ? "resource-open-status" : ""}
                  >
                    {resourceStatus(p, today)}
                  </span>
                </span>
                <h2>{p.name}</h2>
                <p className="resource-provider">{p.by}</p>
                {p.value && <strong className="resource-value">{p.value}</strong>}
                <p className="resource-summary">{p.what}</p>
                <p className="resource-meta">
                  {[p.where, p.stage, p.who].filter(Boolean).join(" · ")}
                </p>
                {(p.closes || p.opens) && (
                  <p className="resource-date">
                    <CalendarDays aria-hidden="true" />
                    {p.closes ? `Closes ${p.closes}` : `Opens ${p.opens}`}
                  </p>
                )}
                <span className="resource-open">
                  Explore opportunity <ArrowUpRight aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
          {filtered.length === 0 && (
            <p className="gw-empty">No resources match. Try another search or reset the filters.</p>
          )}
          {page * 24 < filtered.length && (
            <div className="gw-more">
              <Button size="lg" variant="outline" onClick={() => update("page", page + 1)}>
                Show {Math.min(24, filtered.length - page * 24)} more
              </Button>
            </div>
          )}
        </>
      )}

      <div className="resource-source">
        {research ? (
          <>
            <p>
              Research listings sourced from{" "}
              <a
                href="https://github.com/The-Shivam-garg/Summer-Research-Internship-Programs/tree/208d8df0883c491f2ea9597bbe6c2d9af2f4a789"
                target="_blank"
                rel="noreferrer"
              >
                Summer Research Internship Programs on GitHub <ArrowUpRight aria-hidden="true" />
              </a>
              . Imported 13 December 2026.
            </p>
            <p>
              The source repository was last updated in December 2021. Some links and notes refer to
              older cycles. This is a saved directory, not a live feed; always confirm current
              dates, eligibility and availability on the official page.
            </p>
          </>
        ) : students ? (
          <>
            <p>
              For Students combines resources from{" "}
              <a href="https://idk.social/resources" target="_blank" rel="noreferrer">
                idk.social <ArrowUpRight aria-hidden="true" />
              </a>{" "}
              with 112 listings from{" "}
              <a
                href="https://github.com/The-Shivam-garg/A-to-Z-Resources-for-Students/tree/187134f4284debb4c23ac46c7e44904d51a5ca3d"
                target="_blank"
                rel="noreferrer"
              >
                A to Z Resources for Students on GitHub <ArrowUpRight aria-hidden="true" />
              </a>
              . Imported 13 December 2026.
            </p>
            <p>
              The GitHub README was committed in February 2022 and includes older dates, repeated
              entries and five listings without links. This is a saved directory, not a live feed;
              always confirm current dates, eligibility and availability with the provider.
            </p>
          </>
        ) : (
          <>
            <p>
              Resource listings and application guides sourced from{" "}
              <a href="https://idk.social/resources" target="_blank" rel="noreferrer">
                idk.social <ArrowUpRight aria-hidden="true" />
              </a>
              . Imported 12 December 2026.
            </p>
            <p>
              This is a saved directory, not a live feed. Availability, benefits and eligibility may
              change. Always check the official program page; tips are informal guidance, not
              official rules.
            </p>
          </>
        )}
      </div>

      <Dialog
        open={Boolean(open || road)}
        onOpenChange={(value) => {
          if (!value) {
            setOpen(null);
            setRoad(null);
          }
        }}
      >
        <DialogContent className="resource-dialog">
          {open && (
            <>
              <div className="resource-tags">
                <span>{open.kind}</span>
                <span>{resourceCountry(open)}</span>
                <span>{resourceStatus(open, today)}</span>
              </div>
              <DialogTitle>{open.name}</DialogTitle>
              <DialogDescription>
                {open.by}
                {open.value ? ` · ${open.value}` : ""}
              </DialogDescription>
              <p>{open.what}</p>
              {open.where && (
                <p>
                  Location:{" "}
                  {[resourceCountry(open), open.where !== resourceCountry(open) ? open.where : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {open.closes && <p>Application deadline: {open.closes}</p>}
              {open.opens && <p>Applications open: {open.opens}</p>}
              {(
                [
                  ["Who can apply", open.eligibility],
                  ["How to apply, step by step", open.steps],
                  ["Tips & workarounds", open.workarounds],
                ] as const
              ).map(([title, lines]) =>
                Array.isArray(lines) && lines.length > 0 ? (
                  <section key={title}>
                    <h3>{title}</h3>
                    {title === "How to apply, step by step" ? (
                      <ol>
                        {lines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ol>
                    ) : (
                      <ul>
                        {lines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                ) : null,
              )}
              {!safeResourceUrl(open.url) && (
                <p className="resource-note">
                  The source listing did not include an official link. Search for the provider's
                  current website before applying.
                </p>
              )}
              <p className="resource-note">
                Check current eligibility, benefits and dates with the provider. These listings do
                not imply a DoraDAO partnership.
              </p>
              <div className="resource-dialog-actions">
                {safeResourceUrl(open.url) && (
                  <Button asChild>
                    <a href={safeResourceUrl(open.url)} target="_blank" rel="noreferrer">
                      Visit official page <ArrowUpRight aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {calendarUrl(open) && (
                  <Button asChild variant="outline">
                    <a href={calendarUrl(open)} target="_blank" rel="noreferrer">
                      Add to calendar <CalendarDays aria-hidden="true" />
                    </a>
                  </Button>
                )}
              </div>
            </>
          )}
          {road && (
            <>
              <DialogTitle>{road.title}</DialogTitle>
              <DialogDescription>
                {road.level} · {road.weeks} weeks
              </DialogDescription>
              <p>{road.outcome}</p>
              {road.stages.map((s, i) => (
                <section key={i}>
                  <h3>
                    {i + 1}. {s.title} <small>Weeks {s.weeks}</small>
                  </h3>
                  <p>{s.goal}</p>
                  <ul>
                    {s.topics.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <div className="resource-road-links">
                    {s.resources.map((r, j) => (
                      <a key={j} href={safeResourceUrl(r.url)} target="_blank" rel="noreferrer">
                        {r.title} · {r.by} <ArrowUpRight aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                  <p>
                    <strong>Build:</strong> {s.build}
                  </p>
                </section>
              ))}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
