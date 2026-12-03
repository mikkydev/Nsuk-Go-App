// Pill badge. tone: "clear" (green) | "warning" (amber) | "critical" (red) | "neutral"
export default function StatusBadge({ tone = "neutral", children }) {
  return (
    <span className={"nx-badge nx-badge--" + tone}>
      <span className="nx-badge__dot" />
      {children}
    </span>
  );
}