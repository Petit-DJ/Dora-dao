import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ResourceDirectory } from "@/components/resource-directory";
import { SiteNavbar } from "@/components/site-navbar";
import { SiteFooter } from "@/components/site-footer";

const searchSchema = z.object({
  audience: z.string().default("founders").catch("founders"),
  category: z.string().default("all").catch("all"),
  q: z.string().default("").catch(""),
  where: z.string().default("").catch(""),
  country: z.string().optional().catch(undefined),
  status: z.string().default("").catch(""),
  stage: z.string().default("").catch(""),
  area: z.string().default("").catch(""),
  who: z.string().default("").catch(""),
  page: z.coerce.number().default(1).catch(1),
});

type ResourceSearch = z.infer<typeof searchSchema>;
type ResourceSearchInput = {
  [K in keyof ResourceSearch]?: ResourceSearch[K] | undefined;
};

const validateSearch = {
  types: {} as { input: ResourceSearchInput; output: ResourceSearch },
  parse: (input: unknown) => searchSchema.parse(input ?? {}),
};

export const Route = createFileRoute("/resources")({
  validateSearch,
  head: () => ({
    meta: [
      { title: "Resources for founders, students and researchers | DoraDAO" },
      {
        name: "description",
        content:
          "Explore startup funding, student benefits, campus ambassador programs, scholarships, conferences, learning roadmaps and 64 summer research programs with DoraDAO.",
      },
      { property: "og:title", content: "DoraDAO Resources" },
      {
        property: "og:description",
        content:
          "Find your next opportunity: resources for founders, students and researchers, free to explore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResourcesPage,
});

function ResourcesPage() {
  return (
    <>
      <SiteNavbar />
      <main className="gw-page resource-page">
        <header className="gw-heading">
          <p className="gw-eyebrow">The opportunity shelf</p>
          <h1>
            Find your next
            <br />
            <span>reason to build.</span>
          </h1>
          <p className="gw-intro">
            Funding, campus programs, scholarships, conferences, research opportunities and learning
            paths. Good things to help your ideas go further, all in one place.
          </p>
        </header>
        <ClientOnly fallback={<p role="status">Loading resources...</p>}>
          <ResourceDirectory />
        </ClientOnly>
      </main>
      <SiteFooter />
    </>
  );
}
