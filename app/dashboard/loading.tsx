export default function DashboardLoading() {
  return (
    <main className="content dashboard-loading" aria-label="Loading studio dashboard" aria-busy="true">
      <div className="dashboard-loading-heading">
        <div><div className="skeleton skeleton-label" /><div className="skeleton dashboard-loading-title" /><div className="skeleton dashboard-loading-subtitle" /></div>
        <div className="skeleton dashboard-loading-button" />
      </div>
      <div className="dashboard-loading-kpis">
        {Array.from({ length: 7 }, (_, index) => <div className="card dashboard-loading-card" key={index}><div className="skeleton skeleton-label" /><div className="skeleton skeleton-value" /><div className="skeleton dashboard-loading-subtitle" /></div>)}
      </div>
      <div className="dashboard-loading-grid">
        <div className="card panel dashboard-loading-chart"><div className="skeleton skeleton-label" /><div className="skeleton dashboard-loading-graph" /></div>
        <div className="card panel dashboard-loading-chart"><div className="skeleton skeleton-label" /><div className="skeleton dashboard-loading-actions" /></div>
      </div>
    </main>
  );
}
