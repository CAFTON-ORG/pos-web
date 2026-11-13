"use client";

import { useState } from "react";
import type { NavGroup } from "@/constants/navigation";

/** The open group's id; "" when the person closed them all. */
const KEY = "cafton.sidebar.open-group";

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Private mode or blocked storage: the choice just isn't remembered.
  }
}

/**
 * Which module group is open: one at a time, like an accordion, so the
 * sidebar never grows into a long list. Opening a group closes the one that
 * was open; closing it leaves them all closed. The choice is remembered on
 * this device, and a device that hasn't chosen yet opens the `defaultOpen`
 * group. The group holding the current page opens when you land in it (on
 * load, or by navigating into it). `toggled` turns true on the first click, so
 * the menu only animates in response to the person, never on page load.
 */
export function useNavGroups(activeGroupId: string | null) {
  // undefined: never chosen on this device (follow `defaultOpen`); null: all closed.
  const [openId, setOpenId] = useState<string | null | undefined>(() => {
    if (activeGroupId) return activeGroupId;
    const saved = read();
    return saved === null ? undefined : saved || null;
  });
  const [lastActive, setLastActive] = useState(activeGroupId);
  const [toggled, setToggled] = useState(false);

  // Landing in another group opens it, and closes the rest (React's "adjust state while rendering" pattern).
  if (activeGroupId !== lastActive) {
    setLastActive(activeGroupId);
    if (activeGroupId) setOpenId(activeGroupId);
  }

  const isOpen = (group: NavGroup) => (openId === undefined ? !!group.defaultOpen : openId === group.id);

  const setOpen = (group: NavGroup, open: boolean) => {
    const next = open ? group.id : isOpen(group) ? null : (openId ?? null);
    setOpenId(next);
    write(next ?? "");
    setToggled(true);
  };

  return { isOpen, setOpen, toggled };
}
