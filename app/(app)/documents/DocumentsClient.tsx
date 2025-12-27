"use client";

import DrivePickerButton from "@/components/google/DrivePickerButton";

export default function DocumentsClient() {
  function handlePicked(files: any[]) {
    console.log("Picked files:", files);
    // Next step: POST these IDs to your server
  }

  return (
    <div>
      <h1>Documents</h1>
      <DrivePickerButton onPicked={handlePicked} />
    </div>
  );
}
