import type { Employee } from "../types";

const relative = new Intl.RelativeTimeFormat("en-PH", { numeric: "auto" });

/** "Just now", "12 min ago", "Yesterday", "3 days ago", then a date. */
export function timeAgo(iso: string, now: number) {
  const date = new Date(iso);
  const minutes = Math.round((now - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return relative.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return relative.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (days < 7) return relative.format(-days, "day");
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date(now).getFullYear() && { year: "numeric" }),
  });
}

export function fullDate(iso: string) {
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * What someone's been up to, in a few words: when they last signed in, or for
 * someone who hasn't set up their account yet, when they were invited.
 */
export function activity(employee: Employee, now: number) {
  if (employee.status === "INVITED" || (!employee.lastLoginAt && employee.status !== "DISABLED")) {
    return {
      label: `Invited ${timeAgo(employee.createdAt, now).toLowerCase()}`,
      title: `Invited ${fullDate(employee.createdAt)}`,
    };
  }
  if (!employee.lastLoginAt) return { label: "Never signed in", title: "Never signed in" };
  return {
    label: timeAgo(employee.lastLoginAt, now),
    title: `Last signed in ${fullDate(employee.lastLoginAt)}`,
  };
}

/** The name to show, falling back to the email. */
export const displayName = (employee: Pick<Employee, "name" | "email">) => employee.name || employee.email;
