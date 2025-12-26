import { LeftSidebar } from "@/components/sidebar";
import { ToolbarProvider } from "@/components/toolbar/ToolbarContext";
import { Toolbar } from "@/components/toolbar/Toolbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell" data-shell="app">
      <LeftSidebar/>

      <ToolbarProvider>
        <main className="shell-main">
          <Toolbar />
          <div className="shell-content">{children}</div>
        </main>
      </ToolbarProvider>
    </div>
  );
}
