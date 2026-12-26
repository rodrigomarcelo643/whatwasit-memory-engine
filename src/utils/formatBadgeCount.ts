/**
 * Caps notification and sidebar count badges at "99+" when count reaches 100 or higher.
 */
export function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}
