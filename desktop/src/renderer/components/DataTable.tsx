import { Pager } from './Pager';
import type { DataTableProps } from './types';
import { usePage } from './usePage';
import './data-table.css';

export function DataTable({
  label,
  columns,
  isLastText,
  pageSize = Infinity,
  addedId,
  rows,
}: DataTableProps) {
  const { page, shown, setPage } = usePage(rows, pageSize, addedId);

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
          {shown.map(({ id, cells }) => (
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
      <Pager
        page={page}
        pageSize={pageSize}
        total={rows.length}
        onChange={setPage}
      />
    </div>
  );
}
