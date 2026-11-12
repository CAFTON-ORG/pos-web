"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { confirmLeave } from "@/lib/leave-guard";
import { cn } from "@/lib/utils";
import { useGlobalSearch } from "../hooks/use-global-search";

/**
 * The header's search across the app: pages, products, receipts, customers,
 * suppliers and employees (whatever this person can see). Ctrl/⌘ K focuses it
 * from anywhere. Results drop down under the field: ↑/↓ move through them
 * (focus stays in the field), Enter opens one, Esc closes. Each result is a
 * real link, so it also opens in a new tab. On phones it's an icon that opens
 * a full-width field over the header.
 */
export function GlobalSearch() {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false); // phones: the field is showing
  const { query, groups, loading } = useGlobalSearch(text);
  const results = groups.flatMap((g) => g.results);

  // The highlighted result: back to the first whenever the results change.
  const resultKeys = results.map((r) => r.key).join("|");
  const [active, setActive] = useState(0);
  const [seenKeys, setSeenKeys] = useState(resultKeys);
  if (resultKeys !== seenKeys) {
    setSeenKeys(resultKeys);
    setActive(0);
  }

  // The platform only matters for the hint; this renders on the client only.
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey) return;
      event.preventDefault();
      setExpanded(true);
      setOpen(true);
      setTimeout(() => inputRef.current?.focus());
    }
    // Clicking anywhere else closes the results.
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setExpanded(false);
      }
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  function close() {
    setOpen(false);
    setExpanded(false);
    setText("");
    inputRef.current?.blur();
  }

  function go(href: string) {
    const leave = { cancelled: false, preventDefault: () => (leave.cancelled = true) };
    confirmLeave(leave);
    if (leave.cancelled) return;
    close();
    router.push(href);
  }

  const showPanel = open && text.trim().length > 0;
  const optionId = (i: number) => `${listId}-option-${i}`;

  return (
    <div ref={rootRef} className="relative sm:w-64 lg:w-80">
      {/* Phones: an icon until it's opened. */}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search"
              className={cn("sm:hidden", expanded && "hidden")}
              onClick={() => {
                setExpanded(true);
                setTimeout(() => inputRef.current?.focus());
              }}
            />
          }
        >
          <Search />
        </TooltipTrigger>
        <TooltipContent>Search ({shortcut})</TooltipContent>
      </Tooltip>

      <div className={cn("sm:static sm:block", expanded ? "fixed inset-x-3 top-2 z-50 block sm:inset-auto" : "hidden")}>
        <InputGroup className="h-9 bg-background">
          <InputGroupInput
            ref={inputRef}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                close();
              } else if (event.key === "ArrowDown" && results.length) {
                event.preventDefault();
                setOpen(true);
                setActive((i) => (i + 1) % results.length);
              } else if (event.key === "ArrowUp" && results.length) {
                event.preventDefault();
                setActive((i) => (i - 1 + results.length) % results.length);
              } else if (event.key === "Enter" && results[active]) {
                event.preventDefault();
                go(results[active].href);
              }
            }}
            placeholder="Search products, customers, receipts…"
            aria-label="Search the app"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showPanel && results[active] ? optionId(active) : undefined}
          />
          <InputGroupAddon>{loading ? <Spinner /> : <Search />}</InputGroupAddon>
          <InputGroupAddon align="inline-end">
            {text || expanded ? (
              <InputGroupButton size="icon-xs" aria-label="Close search" onClick={close}>
                <X />
              </InputGroupButton>
            ) : (
              <Kbd className="hidden sm:inline-flex">{shortcut}</Kbd>
            )}
          </InputGroupAddon>
        </InputGroup>

        {showPanel && (
          <div
            id={listId}
            role="listbox"
            aria-label="Search results"
            className="absolute top-full right-0 z-50 mt-2 max-h-[min(28rem,70svh)] w-full overflow-y-auto rounded-2xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 sm:w-[min(26rem,calc(100vw-2rem))] dark:ring-foreground/10"
          >
            {query.length < 2 && groups.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">Keep typing to search…</p>
            ) : groups.length === 0 ? (
              loading ? (
                <p className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-muted-foreground">
                  <Spinner /> Searching…
                </p>
              ) : (
                <p className="flex flex-col items-center gap-1 px-3 py-6 text-center text-sm text-muted-foreground">
                  <SearchX className="size-5" />
                  Nothing matches “{query}”.
                </p>
              )
            ) : (
              groups.map((group) => (
                <div key={group.label} role="group" aria-label={group.label} className="py-1">
                  <p className="px-3 py-1 text-xs font-medium text-muted-foreground">{group.label}</p>
                  {group.results.map((result) => {
                    const index = results.indexOf(result);
                    const Icon = result.icon;
                    return (
                      <Link
                        key={result.key}
                        id={optionId(index)}
                        href={result.href}
                        role="option"
                        aria-selected={index === active}
                        tabIndex={-1}
                        onMouseEnter={() => setActive(index)}
                        onNavigate={confirmLeave}
                        onClick={close}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm outline-none",
                          index === active && "bg-accent text-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">{result.label}</span>
                        {result.hint && (
                          <span className="shrink-0 truncate text-xs text-muted-foreground">{result.hint}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
