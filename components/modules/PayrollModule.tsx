function Divider() {
  return <div className="divider-1" role="separator" aria-hidden="true" />;
}

export function PayrollModule() {
  return (
    <section className="grand-total" data-module="payroll">
      <h3 className="h3" style={{ margin: 0 }}>
        Total Payroll Data
      </h3>

      <Divider />

      <div className="field vertical">
        <div className="fs-body">Date range</div>
        <span className="h3 grand-total-range">mm/dd - mm/dd</span>
      </div>

      <div className="field vertical">
        <div className="fs-body">Cost</div>
        <span className="h3 grand-total-value">$0.00</span>
      </div>
    </section>
  );
}
