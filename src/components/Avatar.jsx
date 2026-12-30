const palette = ["lavender", "aqua", "peach", "blue", "rose"];
export default function Avatar({ name, size = "medium" }) {
  const text = String(name || "Employee").trim();
  const initials = text.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("") || "?";
  const color = palette[[...text].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % palette.length];
  return <span aria-hidden="true" className={`avatar avatar-${size} avatar-${color}`}>{initials}</span>;
}
