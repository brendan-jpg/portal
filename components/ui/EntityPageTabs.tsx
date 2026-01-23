
"use client";

import React, { useState, useRef, useEffect, useCallback, ReactNode } from "react";


// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface TabItem {
  /** Unique identifier for the tab */
  id: string;
  /** Display label */
  label: string;
  /** Optional icon (React node) */
  icon?: ReactNode;
  /** Optional badge count */
  badge?: number;
  /** Tab content */
  content: ReactNode;
  /** Whether this tab is disabled */
  disabled?: boolean;
  /** Entity type for this tab (for styling) - defaults to parent entityType */
  entity?: string;
}

export interface EntityPageTabsProps {
  /** Array of tab configurations */
  tabs: TabItem[];
  /** Default active tab id (defaults to first tab) */
  defaultTabId?: string;
  /** Controlled active tab id */
  activeTabId?: string;
  /** Callback when tab changes */
  onTabChange?: (tabId: string) => void;
  /** Entity type for data attributes (e.g., "contact", "company", "project") */
  entityType?: string;
  /** Entity ID for data attributes */
  entityId?: string;
  /** Optional className for the container */
  className?: string;
  /** Tab bar position */
  tabPosition?: "top" | "left";
  /** Visual variant */
  variant?: "underline" | "pills" | "minimal";
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Whether to persist tab selection in URL hash */
  persistInUrl?: boolean;
  /** Whether to lazy load tab content (only render when active) */
  lazyLoad?: boolean;
  /** Optional rail content (appears in page-side) */
  railContent?: ReactNode;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function EntityPageTabs({
  tabs,
  defaultTabId,
  activeTabId: controlledActiveTabId,
  onTabChange,
  entityType,
  entityId,
  className = "",
  tabPosition = "top",
  variant = "underline",
  size = "md",
  persistInUrl = false,
  lazyLoad = false,
  railContent,
}: EntityPageTabsProps) {
  // ─────────────────────────────────────────────────────────────────────────
  // STATE & REFS
  // ─────────────────────────────────────────────────────────────────────────

  const getInitialTab = useCallback(() => {
    if (persistInUrl && typeof window !== "undefined") {
      const hash = window.location.hash.slice(1);
      if (hash && tabs.some((t) => t.id === hash && !t.disabled)) {
        return hash;
      }
    }
    return defaultTabId || tabs.find((t) => !t.disabled)?.id || tabs[0]?.id || "";
  }, [persistInUrl, defaultTabId, tabs]);

  const [internalActiveTabId, setInternalActiveTabId] = useState(getInitialTab);
  const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>({});
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(
    new Set([getInitialTab()])
  );

  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activeTabId = controlledActiveTabId ?? internalActiveTabId;

  // ─────────────────────────────────────────────────────────────────────────
  // EFFECTS
  // ─────────────────────────────────────────────────────────────────────────

  // Update indicator position
  useEffect(() => {
    const activeButton = tabRefs.current.get(activeTabId);
    const tabList = tabListRef.current;

    if (activeButton && tabList && variant === "underline") {
      const listRect = tabList.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();

      if (tabPosition === "left") {
        setIndicatorStyle({
          top: buttonRect.top - listRect.top,
          height: buttonRect.height,
          width: 2,
          left: 0,
        });
      } else {
        setIndicatorStyle({
          left: buttonRect.left - listRect.left,
          width: buttonRect.width,
          height: 2,
          bottom: 0,
        });
      }
    }
  }, [activeTabId, tabPosition, variant, tabs]);

  // Sync with URL hash
  useEffect(() => {
    if (!persistInUrl) return;

    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash && tabs.some((t) => t.id === hash && !t.disabled)) {
        setInternalActiveTabId(hash);
        setVisitedTabs((prev) => new Set([...prev, hash]));
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [persistInUrl, tabs]);

  // ─────────────────────────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────────────────────────

  const handleTabClick = (tabId: string) => {
    if (tabs.find((t) => t.id === tabId)?.disabled) return;

    if (!controlledActiveTabId) {
      setInternalActiveTabId(tabId);
    }

    setVisitedTabs((prev) => new Set([...prev, tabId]));

    if (persistInUrl) {
      window.history.replaceState(null, "", `#${tabId}`);
    }

    onTabChange?.(tabId);
  };

  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    const enabledTabs = tabs.filter((t) => !t.disabled);
    const currentEnabledIndex = enabledTabs.findIndex(
      (t) => t.id === tabs[currentIndex].id
    );

    let nextIndex: number | null = null;

    if (tabPosition === "left") {
      if (e.key === "ArrowDown") {
        nextIndex = (currentEnabledIndex + 1) % enabledTabs.length;
      } else if (e.key === "ArrowUp") {
        nextIndex =
          (currentEnabledIndex - 1 + enabledTabs.length) % enabledTabs.length;
      }
    } else {
      if (e.key === "ArrowRight") {
        nextIndex = (currentEnabledIndex + 1) % enabledTabs.length;
      } else if (e.key === "ArrowLeft") {
        nextIndex =
          (currentEnabledIndex - 1 + enabledTabs.length) % enabledTabs.length;
      }
    }

    if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = enabledTabs.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = enabledTabs[nextIndex];
      handleTabClick(nextTab.id);
      tabRefs.current.get(nextTab.id)?.focus();
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  const renderTabButton = (tab: TabItem, index: number) => {
    const isActive = tab.id === activeTabId;
    const tabEntity = tab.entity ?? entityType;

    return (
      <button
        key={tab.id}
        ref={(el) => {
          if (el) tabRefs.current.set(tab.id, el);
        }}
        role="tab"
        id={`tab-${tab.id}`}
        aria-selected={isActive}
        aria-controls={`panel-${tab.id}`}
        aria-disabled={tab.disabled}
        tabIndex={isActive ? 0 : -1}
        disabled={tab.disabled}
        onClick={() => handleTabClick(tab.id)}
        onKeyDown={(e) => handleKeyDown(e, index)}
        className="ept-tab"
        data-active={isActive || undefined}
        data-disabled={tab.disabled || undefined}
        data-tab-id={tab.id}
        data-entity={tabEntity}
      >
        {tab.icon && <span className="ept-tab-icon">{tab.icon}</span>}
        <span className="ept-tab-label">{tab.label}</span>
        {tab.badge !== undefined && tab.badge > 0 && (
          <span className="ept-tab-badge">{tab.badge > 99 ? "99+" : tab.badge}</span>
        )}
      </button>
    );
  };

  const renderTabPanel = (tab: TabItem) => {
    const isActive = tab.id === activeTabId;
    const shouldRender = lazyLoad ? visitedTabs.has(tab.id) : true;

    return (
      <div
        key={tab.id}
        role="tabpanel"
        id={`panel-${tab.id}`}
        aria-labelledby={`tab-${tab.id}`}
        hidden={!isActive}
        className="ept-panel"
        data-active={isActive || undefined}
        tabIndex={0}
      >
        {shouldRender && tab.content}
      </div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────

  if (!tabs.length) return null;

  return (
    <div
      className={`page-grid ${className}`}
      data-entity={entityType}
      data-id={entityId}
    >
      <div className="page-main">
        <div
          className="ept-container"
          data-position={tabPosition}
          data-variant={variant}
          data-size={size}
        >
          {/* Tab List */}
          <div
            ref={tabListRef}
            role="tablist"
            aria-orientation={tabPosition === "left" ? "vertical" : "horizontal"}
            className="ept-tablist"
          >
            {tabs.map(renderTabButton)}

            {/* Animated Indicator (underline variant only) */}
            {variant === "underline" && (
              <span
                className="ept-indicator"
                style={indicatorStyle}
                data-entity={tabs.find((t) => t.id === activeTabId)?.entity ?? entityType}
                aria-hidden="true"
              />
            )}
          </div>

          {/* Tab Panels */}
          <div className="ept-panels">{tabs.map(renderTabPanel)}</div>
        </div>
      </div>

      {/* Rail Slot */}
      <aside className="page-side" id={`${entityType}-rail`}>
        {railContent}
      </aside>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER COMPONENT: Section (for use within tab content)
// ─────────────────────────────────────────────────────────────────────────────

export interface TabSectionProps {
  label: string;
  entityType?: string;
  children: ReactNode;
  className?: string;
}

export function TabSection({
  label,
  entityType,
  children,
  className = "",
}: TabSectionProps) {
  return (
    <section data-entity={entityType} className={className}>
      {children}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Empty State
// ─────────────────────────────────────────────────────────────────────────────

export interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return <div className="muted">{message}</div>;
}