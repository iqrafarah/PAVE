// Asked once per company while the tab is open; a second card of the same company waits for the same answer.
const lookups = new Map<string, Promise<string | null>>();

/**
 * The logo of a company on a vacancy that came without one, looked up on the company's own site (function
 * company-logo, as iOS CompanyLogos). Null when there is none: the card then shows an icon, never a letter.
 */
export function useCompanyLogos() {
  const functions = useVacancyFunctions();
  const known = useState<Record<string, string | null>>('pave-company-logos', () => ({}));

  async function ask(company: string, city: string | undefined) {
    const answer = (await functions.call('company-logo', { company, ...(city ? { city } : {}) })) as { logoUrl?: unknown } | null;
    const url = typeof answer?.logoUrl === 'string' && answer.logoUrl.startsWith('https://') ? answer.logoUrl : null;
    // An unanswered call is not remembered, so it is tried again later.
    return { url, isAnswered: answer !== null };
  }

  function lookUp(company: string, city?: string): Promise<string | null> {
    const key = companyKey(company, city);
    if (key in known.value) return Promise.resolve(known.value[key] ?? null);
    const running = lookups.get(key);
    if (running) return running;
    const lookup = ask(company, city).then(({ url, isAnswered }) => {
      if (isAnswered) known.value = { ...known.value, [key]: url };
      lookups.delete(key);
      return url;
    });
    lookups.set(key, lookup);
    return lookup;
  }

  return { lookUp };
}
