/** Calls one of the edge functions around a vacancy with the user's own session; null when it did not answer. */
export function useVacancyFunctions() {
  const supabase = useUntypedSupabase();
  const { url: supabaseUrl, key: publishableKey } = useRuntimeConfig().public.supabase;

  async function call(name: 'company-logo' | 'company-about', body: Record<string, unknown>): Promise<unknown | null> {
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (!accessToken) return null;
    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}`, apikey: publishableKey },
        body: JSON.stringify(body),
      });
      return response.ok ? ((await response.json()) as unknown) : null;
    } catch {
      return null;
    }
  }

  return { call };
}
