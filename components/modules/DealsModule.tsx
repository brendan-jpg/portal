function Divider() {
  return <div className="divider-1" role="separator" aria-hidden="true" />;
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
    <div className="field vertical">
      <div className="fs-body">{label}</div>
      <span className={`h3 ${valueClassName}`}>{value}</span>
    </div>
  );
}

export default function DealsModule() {
  return (
    <section className="grand-margin-root" data-module="deal">
      <h3 className="h3" style={{ margin: 0 }}>
        Total Deal Data
      </h3>

      <Divider />

      <Field
        label="Total MRR"
        value="$0.00"
        valueClassName="deals-total-mrr"
      />
    </section>
  );
}
