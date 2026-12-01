const QUERY_KEY = 'vacature';

/** The vacancy that is open on this page, kept in the address (?vacature=…) so the back button closes it. */
export function useOpenVacancy() {
  const route = useRoute();
  const router = useRouter();

  const openId = computed(() => (typeof route.query[QUERY_KEY] === 'string' ? route.query[QUERY_KEY] : null));

  function open(id: string | null) {
    const query = { ...route.query };
    if (id) query[QUERY_KEY] = id;
    else delete query[QUERY_KEY];
    return router.push({ query });
  }

  return { openId, open };
}
