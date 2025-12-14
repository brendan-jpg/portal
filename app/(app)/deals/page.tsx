import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { getDeals } from "@/lib/deals/queries";
import { DealsBoard } from "@/components/deals/DealsBoard";

export default async function DealsPage() {
  const supabase = await supabaseServer();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const deals = await getDeals();

  return (
    <main className="pm-page">
      <DealsBoard deals={deals} />
    </main>
  );
}
