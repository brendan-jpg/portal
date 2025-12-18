"use client";

import * as React from "react";

export default function ArchiveCreate({
  buttonLabel = "New",
  children,
}: {
  buttonLabel?: string;
  children: (ctx: { close: () => void }) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);

  function close() {
    setOpen(false);
  }

  return (
    <div className="pm-archive-create">
      {!open ? (
        <button className="pm-btn" type="button" onClick={() => setOpen(true)}>
          {buttonLabel}
        </button>
      ) : (
        <div className="pm-archive-create__panel">
          {children({ close })}
          <button
            className="pm-btn"
            type="button"
            onClick={close}
            style={{ marginLeft: 8 }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
