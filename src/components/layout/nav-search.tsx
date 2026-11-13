"use client";

import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { useSidebar } from "@/components/ui/sidebar";
import { confirmLeave } from "@/lib/leave-guard";
import { SEARCH_RESULTS_ID } from "./nav-links";

/**
 * Filters the sidebar to the pages whose name matches ("stock", "suppliers").
 * Enter opens the first match, ↓ moves into the results, Esc clears. Hidden on
 * the icon rail, where there's no room for it. (Searching records, and Ctrl/⌘ K,
 * belong to the header's global search.)
 */
export function NavSearch({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const results = () => [...document.querySelectorAll<HTMLAnchorElement>(`#${SEARCH_RESULTS_ID} a`)];

  return (
    <InputGroup className="h-8 bg-background group-data-[collapsible=icon]:hidden">
      <InputGroupInput
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && query) {
            event.preventDefault();
            onQuery("");
          } else if (event.key === "ArrowDown") {
            const first = results()[0];
            if (first) {
              event.preventDefault();
              first.focus();
            }
          } else if (event.key === "Enter") {
            const first = results()[0];
            if (!first) return;
            event.preventDefault();
            const leave = { cancelled: false, preventDefault: () => (leave.cancelled = true) };
            confirmLeave(leave);
            if (leave.cancelled) return;
            router.push(first.getAttribute("href")!);
            onQuery("");
            if (isMobile) setOpenMobile(false);
          }
        }}
        placeholder="Find a page"
        aria-label="Find a page"
        aria-controls={query ? SEARCH_RESULTS_ID : undefined}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      {query && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Clear" onClick={() => onQuery("")}>
            <X />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
