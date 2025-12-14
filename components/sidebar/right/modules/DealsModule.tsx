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

export default function DealsModule() {
  return (
    <section className="pm-grand-margin-root" data-module="deal">
      <h3 className="pm-h3" style={{ margin: 0 }}>
        Total Deal Data
      </h3>

      <Divider />

      <Field
        label="Total MRR"
        value="$0.00"
        valueClassName="pm-deals-total-mrr"
      />
    </section>
  );
}
