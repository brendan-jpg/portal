function Divider() {
  return <div className="pm-divider-1" role="separator" aria-hidden="true" />;
}

function Field({
  label,
  value,
  valueClassName = "",
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="pm-field pm-vertical">
      <div className="pm-fs-body-lg">{label}</div>
      <span className={`pm-h3 ${valueClassName}`}>{value}</span>
    </div>
  );
}

export function RevenueModule() {
  return (
    <section className="pm-grand-margin-root" data-module="revenue">
      <h3 className="pm-h3" style={{ margin: 0 }}>
        Total Project Data
      </h3>

      <Divider />

      <Field label="Date range" value="All time" valueClassName="pm-revenue-summary-date" />
      <Field label="Service" value="All services" valueClassName="pm-revenue-summary-service" />
      <Field label="Total revenue" value="$0.00" valueClassName="pm-grand-margin-budget" />
      <Field label="Total cost" value="$0.00" valueClassName="pm-grand-margin-total-cost" />
      <Field label="Total profit" value="$0.00" valueClassName="pm-grand-margin-profit" />
      <Field label="Weighted margin" value="0%" valueClassName="pm-grand-margin-percent" />
    </section>
  );
}
