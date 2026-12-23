export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg bg-danger-surface px-4 py-3 text-left text-sm leading-6 text-danger wrap-anywhere"
    >
      {children}
    </p>
  );
}
