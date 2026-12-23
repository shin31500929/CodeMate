export function CodeBlock({ label, code }: { label?: string; code: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <h3 className="text-sm text-muted">{label}</h3>}
      <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-4 font-mono text-sm leading-6">
        {code}
      </pre>
    </div>
  );
}
