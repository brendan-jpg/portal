
import * as React from "react";
// app/(app)/page.tsx
import FounderDashboard from "@/components/dashboard/layouts/FounderDashboard";

export default async function DashboardPage() {
  // For now: always render founder. (We’ll swap to role-based routing next.)
  return <FounderDashboard />;
}

