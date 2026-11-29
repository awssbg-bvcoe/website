"use client";

import { useEffect } from "react";
import { mountMusic } from "@/lib/music";

/** Runs the background music on this page (no UI: the speaker button switches it with the effects). */
export function Music() {
  useEffect(() => mountMusic(), []);
  return null;
}
