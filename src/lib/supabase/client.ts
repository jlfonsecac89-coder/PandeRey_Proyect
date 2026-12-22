export function createClient() {
  return {
    auth: {
      async getSession() {
        try {
          const res = await fetch("/api/auth/session", { cache: "no-store" });
          if (!res.ok) return { data: { session: null }, error: null };
          const json = (await res.json()) as { session: unknown };
          return { data: { session: json.session ?? null }, error: null };
        } catch {
          return { data: { session: null }, error: null };
        }
      },
      onAuthStateChange(
        cb: (event: string, session: unknown) => void
      ): { data: { subscription: { unsubscribe: () => void } } } {
        void cb;
        return {
          data: {
            subscription: {
              unsubscribe: () => {},
            },
          },
        };
      },
    },
  };
}
