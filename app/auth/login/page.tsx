// app/auth/login/page.tsx
import LoginForm from "./LoginForm";

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { next?: string };
}) {
  const rawNext = typeof searchParams?.next === "string" ? searchParams.next : "/";
  const next = rawNext.startsWith("/") ? rawNext : "/"; // prevent open-redirects

  return <LoginForm next={next} />;
}
