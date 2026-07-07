export function cn(...items: Array<string | false | undefined>) {
  return items.filter(Boolean).join(" ");
}
