import { profile } from "./profile";

export const roleIds = ["engineer", "intern", "research"] as const;
export type RoleId = typeof roleIds[number];
export type CareerCanvas = { layout: "timeline" | "compare"; roles: RoleId[] };

const roleTitles = {
  engineer: "Junior Engineer",
  intern: "Data Analyst Intern",
  research: "Deep Learning Research Assistant",
} as const;

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function careerMonth(date: string) {
  const [month, year] = date.split(" ");
  return Number(year) * 12 + months.indexOf(month);
}

// Sort by the start of each role so overlapping appointments remain visible.
export const careerRecords = roleIds.flatMap(id => {
  const role = profile.experience.find(item => item.role === roleTitles[id]);
  return role ? [{ id, ...role }] : [];
}).sort((a, b) => careerMonth(a.start) - careerMonth(b.start));

export function readCanvas(value: unknown): CareerCanvas | null {
  if (!value || typeof value !== "object") return null;
  const { layout, roles } = value as Partial<CareerCanvas>;
  if (layout !== "timeline" && layout !== "compare") return null;
  if (!Array.isArray(roles) || !roles.length || roles.length > roleIds.length) return null;
  const selected = careerRecords.filter(record => roles.includes(record.id)).map(record => record.id);
  if (selected.length !== roles.length) return null;
  return { layout: selected.length === 1 ? "timeline" : layout, roles: selected };
}

export function careerChoice(choice: unknown): CareerCanvas | null {
  if (choice === "experience") return readCanvas({ layout: "timeline", roles: roleIds });
  if (choice === "research") return { layout: "timeline", roles: ["research"] };
  if (typeof choice !== "string" || choice.length > 150 || !choice.startsWith("{")) return null;
  try { return readCanvas(JSON.parse(choice)); } catch { return null; }
}
