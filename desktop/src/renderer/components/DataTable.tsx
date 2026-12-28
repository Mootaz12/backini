import type { DataTableProps } from './types';
import './data-table.css';

export function DataTable({
  label,
  columns,
  isLastText,
  rows,
}: DataTableProps) {
  return (
    <div className="data-table-box">
      <table
        className="data-table"
        aria-label={label}
        data-last-text={isLastText}
      >
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id}>
              {cells.map((cell, index) => (
                <td key={columns[index]} data-label={columns[index]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
