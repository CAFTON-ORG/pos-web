"use client";

import { useState } from "react";
import type { NavGroup } from "@/constants/navigation";

const KEY = "cafton.sidebar.groups";

type Saved = Record<string, boolean>;

function read(): Saved {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Saved) : {};
  } catch {
    return {};
  }
}

function write(saved: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Private mode or blocked storage: the choice just isn't remembered.
  }
}

/**
 * Which module groups are open. Each person's open/close choice is remembered
 * on this device; a group they haven't touched follows its `defaultOpen`. The
 * group holding the current page opens when you land in it (on load, or by
 * navigating into it), without overwriting the saved choice, and stays open
 * until you close it. `toggled` turns true on the first click, so the menu
 * only animates in response to the person, never on page load.
 */
export function useNavGroups(activeGroupId: string | null) {
  const [saved, setSaved] = useState(read);
  // Groups opened for you this session because you landed in them.
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set(activeGroupId ? [activeGroupId] : []));
  const [lastActive, setLastActive] = useState(activeGroupId);
  const [toggled, setToggled] = useState(false);

  // Landing in another group reveals it (React's "adjust state while rendering" pattern).
  if (activeGroupId !== lastActive) {
    setLastActive(activeGroupId);
    if (activeGroupId && !revealed.has(activeGroupId)) setRevealed(new Set(revealed).add(activeGroupId));
  }

  const isOpen = (group: NavGroup) => revealed.has(group.id) || (saved[group.id] ?? !!group.defaultOpen);

  const setOpen = (group: NavGroup, open: boolean) => {
    const next = { ...saved, [group.id]: open };
    setSaved(next);
    write(next);
    if (!open && revealed.has(group.id)) {
      const rest = new Set(revealed);
      rest.delete(group.id);
      setRevealed(rest);
    }
    setToggled(true);
  };

  return { isOpen, setOpen, toggled };
}
