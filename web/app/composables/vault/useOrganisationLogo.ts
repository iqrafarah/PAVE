// The logo of an organisation that came without one, from its own website (Edge Function company-logo, as iOS
// CompanyLogos). Only the name goes out. One lookup per name while the page is open, also when nothing was found.

const lookups = new Map<string, Promise<string | null>>();

async function lookUp(name: string) {
  const supabase = useUntypedSupabase();
  try {
    const { data, error } = await supabase.functions.invoke<{ logoUrl?: string }>('company-logo', { body: { company: name } });
    if (error) return null;
    return typeof data?.logoUrl === 'string' && data.logoUrl.startsWith('https://') ? data.logoUrl : null;
  } catch {
    return null;
  }
}

/** The address of the logo, or null while it is looked up and when there is none. A null name looks nothing up. */
export function useOrganisationLogo(name: () => string | null) {
  const logoUrl = ref<string | null>(null);

  watch(
    name,
    async (value) => {
      logoUrl.value = null;
      const wanted = value?.trim();
      if (!wanted || !import.meta.client) return;
      const key = wanted.toLocaleLowerCase('nl');
      let lookup = lookups.get(key);
      if (!lookup) {
        lookup = lookUp(wanted);
        lookups.set(key, lookup);
      }
      const found = await lookup;
      if (name()?.trim() === wanted) logoUrl.value = found;
    },
    { immediate: true },
  );

  return logoUrl;
}
