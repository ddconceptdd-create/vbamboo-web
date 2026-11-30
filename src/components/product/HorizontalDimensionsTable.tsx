/** Dimensions as one horizontal table: a header row of names, a row of values (mm). */
export default function HorizontalDimensionsTable({
  label,
  unit,
  columns,
}: {
  label: string;
  unit: string;
  columns: { label: string; value: string }[];
}) {
  if (!columns.length) return null;
  return (
    <table className="dim-table" style={{ '--cols': columns.length } as React.CSSProperties}>
      <thead>
        <tr>
          <th scope="col">{label}</th>
          {columns.map((c) => (
            <th key={c.label} scope="col">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td data-label={label}>{unit}</td>
          {columns.map((c, i) => (
            <td key={c.label} data-label={c.label} style={{ '--d': `${(i + 1) * 60}ms` } as React.CSSProperties}>
              {c.value}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
