import { LeftSidebar } from "@/components/sidebar/left";
import { ToolbarProvider } from "@/components/toolbar/ToolbarContext";
import { Toolbar } from "@/components/toolbar/Toolbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pm-shell" data-shell="app">
      <LeftSidebar />

      <ToolbarProvider>
        <main className="pm-shell-main">
          <Toolbar />
          <div className="pm-shell-content">{children}</div>
        </main>
      </ToolbarProvider>
    </div>
  );
}
