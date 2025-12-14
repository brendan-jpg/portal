import { LeftSidebar } from "@/components/sidebar/left";
import { RightSidebar } from "@/components/sidebar/right";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pm-shell" data-shell="app">
      <LeftSidebar />
      <main className="pm-shell-main">{children}</main>
      <RightSidebar />
    </div>
  );
}
