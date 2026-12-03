export default function LoadingState() {
  return (
    <div className="nx-loading" role="status">
      <div className="nx-loading__spinner" />
      <p>Loading your dashboard...</p>
    </div>
  );
}