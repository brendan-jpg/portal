// app/(auth)/login/page.tsx
import LoginForm from "./LoginForm";

type Props = {
  searchParams?: Promise<{ next?: string }> | { next?: string };
};

export default async function LoginPage({ searchParams }: Props) {
  const sp =
    searchParams && typeof (searchParams as any).then === "function"
      ? await (searchParams as Promise<{ next?: string }>)
      : (searchParams as { next?: string } | undefined);

  const rawNext = typeof sp?.next === "string" ? sp.next : "/";
  const next = rawNext.startsWith("/") ? rawNext : "/"; // prevent open redirects

  return <LoginForm next={next} />;
}
