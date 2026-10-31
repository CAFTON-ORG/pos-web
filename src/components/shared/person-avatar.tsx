import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

// One color assigned per person so avatars are distinguishable. All dark and
// saturated, so white text always reads. Theme-independent: they identify people, not states.
/* eslint-disable no-restricted-syntax -- identity colors, not theme colors */
const AVATAR_COLORS = [
  "bg-[#7A1CAC] text-white",
  "bg-[#6A1E55] text-white",
  "bg-[#5C3E94] text-white",
  "bg-[#408A71] text-white",
  "bg-[#1F7D53] text-white",
];
/* eslint-enable no-restricted-syntax */

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 2147483647;
  }
  return hash;
}

export function avatarColor(seed: string) {
  return AVATAR_COLORS[hashString(seed) % AVATAR_COLORS.length];
}

export function personInitials(label: string) {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return label.trim().slice(0, 2).toUpperCase() || "?";
}

/** A colored initials avatar for a person. `seed` (default: email) decides the
 * color; the initials come from the name, falling back to email. */
export function PersonAvatar({
  name,
  email,
  seed,
  size,
  className,
}: {
  name?: string | null;
  email: string;
  seed?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const label = name?.trim() || email;
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback className={cn("font-semibold", avatarColor(seed ?? email))}>
        {personInitials(label)}
      </AvatarFallback>
    </Avatar>
  );
}
