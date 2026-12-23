import { useState } from 'react';

// One section of the dashboard. Pass "table" to add a button that swaps
// the chart for the same numbers in a table.
export function Card({ title, subtitle, action, table, className = '', children }) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section className={`card ${className}`}>
      <header className="card-header">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {table && (
          <button className="button button-small" onClick={() => setShowTable(!showTable)}>
            {showTable ? 'View chart' : 'View table'}
          </button>
        )}
        {action}
      </header>
      {showTable ? <DataTable {...table} /> : children}
    </section>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) => (
                <td key={columns[index]}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
