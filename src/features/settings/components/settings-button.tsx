"use client";

import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSettingsModal } from "../hooks/use-settings-modal";

/** The header's gear: opens Settings over the page you're on, where you left it last. */
export function SettingsButton() {
  const { open, isOpen } = useSettingsModal();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Settings"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onClick={() => open()}
          />
        }
      >
        <Settings />
      </TooltipTrigger>
      <TooltipContent>Settings</TooltipContent>
    </Tooltip>
  );
}
