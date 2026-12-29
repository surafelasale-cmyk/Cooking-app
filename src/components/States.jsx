export function EmptyState({ title, description, action }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center"
    >
      <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-sm text-stone-600">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center rounded-xl border border-stone-200 bg-white px-6 py-12"
    >
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-orange-600" />
      <span className="ml-3 text-sm font-medium text-stone-600">{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message = "Please try again in a moment.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center"
    >
      <h2 className="text-lg font-semibold text-red-900">{title}</h2>
      <p className="mt-2 text-sm text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          Try again
        </button>
      )}
    </div>
  );
}
