export default function CustomersLoading() {
  return (
    <main className="content" aria-busy="true" aria-label="Loading customer directory">
      <div className="skeleton skeleton-heading" />
      <div className="customer-stat-grid">
        {Array.from({ length: 4 }, (_, index) => <div className="card customer-stat skeleton-card" key={index}><div className="skeleton skeleton-label" /><div className="skeleton skeleton-value" /></div>)}
      </div>
      <div className="card customer-loading-table">
        <div className="skeleton skeleton-toolbar" />
        {Array.from({ length: 6 }, (_, index) => <div className="skeleton skeleton-row" key={index} />)}
      </div>
    </main>
  );
}
