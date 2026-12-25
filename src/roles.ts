/** What a room starts with, until somebody writes another list. */
export const FIRST_ROLES = ["Host", "Timekeeper", "Scribe"];
export const MAX_ROLES = 20;
export const MAX_ROLE = 40;

/** One role on each line. Empty lines and repeated roles are left out. */
export function readRoles(text: string): string[] {
  const roles: string[] = [];
  for (const line of text.split("\n")) {
    const role = line.trim().replace(/\s+/g, " ").slice(0, MAX_ROLE).trim();
    if (role && !roles.some((r) => r.toLowerCase() === role.toLowerCase())) roles.push(role);
  }
  return roles.slice(0, MAX_ROLES);
}

/** One sentence about how people and roles fit, or null while everybody can still choose. */
export function fitOf(people: number, holders: number, free: number, iHoldOne: boolean) {
  if (free === 0 && !iHoldOne)
    return "All roles are taken, so you have none this time. Change the list to add one, or wait until somebody releases a role.";
  if (free > 0 && holders >= people)
    return `Everybody has a role and ${free} ${free === 1 ? "is" : "are"} still free. Take a second one, or leave ${free === 1 ? "it" : "them"} free.`;
  return null;
}
