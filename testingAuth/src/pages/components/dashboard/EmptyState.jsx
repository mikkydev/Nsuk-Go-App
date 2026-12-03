
export default function EmptyState({ title, text }) {
  return (
    <div className="nx-empty">
      <p className="nx-empty__title">{title}</p>
      {text && <p className="nx-empty__text">{text}</p>}
    </div>
  );
}