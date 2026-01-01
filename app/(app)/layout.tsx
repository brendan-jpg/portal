import { LeftSidebar } from "@/components/sidebar";
import { ToolbarProvider } from "@/components/toolbar/ToolbarContext";
import ToolbarRenderer from "@/components/toolbar/ToolbarRenderer";
import ToolbarRightInjector from "@/components/toolbar/right/ToolbarRightInjector";
import ToolbarAutoTitleInjector from "@/components/toolbar/left/ToolbarAutoTitleInjector";

export default function AppLayout({
  children,
  panel,
}: {
  children: React.ReactNode;
  panel: React.ReactNode;
}) {
  return (
    <div className="shell" data-shell="app">
      <LeftSidebar />

      <ToolbarProvider>
        <main className="shell-main">
          <ToolbarRenderer />

          {/* Inject default LEFT title for every route (and resolve ID pages) */}
          <ToolbarAutoTitleInjector />

          {/* Inject RIGHT notifications/profile */}
          <ToolbarRightInjector />

          <div className="shell-content">{children}</div>
        </main>
      </ToolbarProvider>

      {/* Settings / misc panels slot (overlay) */}
      {panel}
    </div>
  );
}
