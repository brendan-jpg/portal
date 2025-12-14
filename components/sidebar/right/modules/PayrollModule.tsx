function Divider() {
  return <div className="pm-divider-1" role="separator" aria-hidden="true" />;
}

export function PayrollModule() {
  return (
    <section className="pm-grand-total" data-module="payroll">
      <h3 className="pm-h3" style={{ margin: 0 }}>
        Total Payroll Data
      </h3>

      <Divider />

      <div className="pm-field pm-vertical">
        <div className="pm-fs-body-lg">Date range</div>
        <span className="pm-h3 pm-grand-total-range">mm/dd - mm/dd</span>
      </div>

      <div className="pm-field pm-vertical">
        <div className="pm-fs-body-lg">Cost</div>
        <span className="pm-h3 pm-grand-total-value">$0.00</span>
      </div>
    </section>
  );
}
