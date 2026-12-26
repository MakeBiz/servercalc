/** Небольшая своя таблица страницы (26.12.2026). На телефоне помещается целиком: без минимальной ширины .tbl */
export default function Facts({ cols, rows, note }) {
  return (
    <>
      <div className="tbl-wrap mt">
        <div className="tbl-scroll">
          <table className="tbl" style={{ minWidth: 0 }}>
            <thead><tr>{cols.map((c, i) => <th key={c} style={{ padding: '12px 10px', textAlign: i && i === cols.length - 1 ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {r.map((x, j) => <td key={j} style={{ padding: '11px 10px', ...(typeof x === 'string' && x.length < 10 && /[₽с]$/.test(x) ? { whiteSpace: 'nowrap' } : null), ...(j === 0 ? { fontWeight: 600 } : null), ...(j && j === r.length - 1 ? { textAlign: 'right' } : null) }}>{x}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {note && <p className="faint" style={{ marginTop: 12 }}>{note}</p>}
    </>
  );
}
