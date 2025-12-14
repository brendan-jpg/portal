import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export async function supabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          // Next's cookie store shape can vary slightly, so we use `any` safely.
          return (cookieStore as any).getAll?.() ?? [];
        },

        setAll(cookiesToSet) {
          // In Server Components, cookie writes may throw — that's OK.
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              (cookieStore as any).set?.(name, value, options);
            });
          } catch {
            // ignore in Server Component context
          }
        },
      },
    }
  );
}
