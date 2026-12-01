/**
 * What Ayla found on the web about a company (iOS CompanyAbout, function company-about): what it does, a few facts
 * that matter for applying, and the pages it came from.
 */
export interface CompanyAbout {
  about: string;
  sector: string | null;
  size: string | null;
  locations: string[];
  website: string | null;
  facts: { label: string; text: string }[];
  sources: { title: string; url: string }[];
  foundAt: string;
}

const KEEPS_FOR_MS = 30 * 86_400_000;
const PLAIN_DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function httpsUrl(value: unknown) {
  if (typeof value !== 'string') return null;
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

/** The function's answer; sources that are not https are dropped, and without any source it is not shown. */
export function parseCompanyAbout(answer: unknown): CompanyAbout | null {
  const body = (answer ?? {}) as { about?: Record<string, unknown>; foundAt?: unknown };
  const found = body.about;
  const about = text(found?.about);
  if (!found || !about) return null;

  const sources = (Array.isArray(found.sources) ? found.sources : []).flatMap((source: { title?: unknown; url?: unknown }) => {
    const url = httpsUrl(source?.url);
    return url ? [{ title: text(source.title) ?? new URL(url).hostname, url }] : [];
  });
  if (!sources.length) return null;

  const facts = (Array.isArray(found.facts) ? found.facts : []).flatMap((fact: { label?: unknown; text?: unknown }) => {
    const label = text(fact?.label);
    const factText = text(fact?.text);
    return label && factText ? [{ label, text: factText }] : [];
  });
  return {
    about,
    sector: text(found.sector),
    size: text(found.size),
    locations: (Array.isArray(found.locations) ? found.locations : []).filter((place): place is string => Boolean(text(place))),
    website: text(found.website),
    facts,
    sources,
    foundAt: text(body.foundAt) ?? new Date().toISOString(),
  };
}

/** The company's own site as a link, only for a plain domain. */
export function companyWebsiteUrl(about: CompanyAbout) {
  return about.website && PLAIN_DOMAIN.test(about.website) ? `https://${about.website}` : null;
}

export function companyKey(company: string, city?: string | null) {
  return `${company}|${city ?? ''}`.toLowerCase().trim();
}

/** A looked-up company is kept in this browser for a month, so asking again costs nothing. */
export function isCompanyAboutFresh(about: CompanyAbout, now = Date.now()) {
  const foundAt = new Date(about.foundAt).getTime();
  return Number.isFinite(foundAt) && now - foundAt < KEEPS_FOR_MS;
}
