export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="panel flush skels" role="status" aria-label="Checking tokens">
      {Array.from({ length: rows }, (_, i) => <div key={i} style={{ animationDelay: `${i * 70}ms` }}><i /><span /><span /><span /></div>)}
    </div>
  );
}

export function Problem({ text, retry }: { text: string; retry: () => void }) {
  return <div className="note" role="alert"><p>{text}</p><button className="btn quiet" onClick={retry}>Try again</button></div>;
}
