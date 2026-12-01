// Shown when a page's data fails to load (server down, network error).
export default function LoadError({ message, onRetry }) {
  return (
    <div className="card center" role="alert" data-testid="load-error">
      <p className="form-error">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
