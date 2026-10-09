// Validate the complete selection before the Factory can access the database.
export function parseOnlySlugs(args) {
  const options = args.filter(arg => arg === "--only-slugs" || arg.startsWith("--only-slugs="));
  if (options.length === 0) return null;
  if (options.length !== 1) throw new Error("--only-slugs must be provided exactly once.");
  if (!options[0].startsWith("--only-slugs=")) throw new Error("Use --only-slugs=slug1,slug2,...");
  const slugs = options[0].slice("--only-slugs=".length).split(",");
  const seen = new Set();
  for (const slug of slugs) {
    if (!slug) throw new Error("--only-slugs contains an empty slug.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid slug in --only-slugs: ${JSON.stringify(slug)}`);
    if (seen.has(slug)) throw new Error(`Duplicate slug in --only-slugs: ${slug}`);
    seen.add(slug);
  }
  return slugs;
}

export function selectMissionContent(catalog, slugs) {
  if (slugs === null) return catalog.filter(({ content }) => content.editorial_review?.status === "approved");
  for (const slug of slugs) {
    const matches = catalog.filter(({ content }) => content.slug === slug);
    if (matches.length === 0) throw new Error(`Unknown catalogue slug in --only-slugs: ${slug}`);
    if (matches.length !== 1) throw new Error(`Duplicate catalogue slug in --only-slugs: ${slug}`);
    if (matches[0].content.editorial_review?.status !== "approved") throw new Error(`Knowledge Node is not approved: ${slug}`);
  }
  const selected = new Set(slugs);
  return catalog.filter(({ content }) => selected.has(content.slug));
}
