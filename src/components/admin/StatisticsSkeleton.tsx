import "./StatisticsSkeleton.css";

export function StatisticsSkeleton({kind="cards",count=6}:{kind?:"cards"|"rows";count?:number}) {
  return <div className={"statistics-skeleton statistics-skeleton-"+kind} role="status" aria-label="Loading statistics">
    <span className="statistics-skeleton-announcement">Loading statistics…</span>
    {Array.from({length:count},(_,index)=><div className="statistics-skeleton-item" key={index} aria-hidden="true">
      <span/><span/><span/>
    </div>)}
  </div>;
}
