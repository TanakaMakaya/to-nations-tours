"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";

/**
 * Re-renders the page when an editor saves in the Payload admin's
 * Live Preview. Only mounts inside an iframe, so normal visitors never load it.
 */
export default function LivePreviewRefresh() {
  const router = useRouter();
  const inIframe = useSyncExternalStore(
    () => () => {},
    () => window.self !== window.top,
    () => false,
  );

  if (!inIframe) return null;

  return (
    <RefreshRouteOnSave
      refresh={() => router.refresh()}
      serverURL={window.location.origin}
    />
  );
}
