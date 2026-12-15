import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Loader } from './Loader';
import { EmptyState } from './EmptyState';
import { GlassSelect } from './GlassSelect';
import './DataTable.css';

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10 / page' },
  { value: '12', label: '12 / page' },
  { value: '15', label: '15 / page' },
  { value: '25', label: '25 / page' },
];

export function DataTable({
  columns = [],
  rows = [],
  loading = false,
  meta = null,
  onPageChange = null,
  onLimitChange = null,
  onRowClick = null,
  emptyTitle = 'No records found',
  emptyDescription = 'No matching data is available.',
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader />
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="card">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="data-table-wrapper">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row._id || row.id || idx}
                className={onRowClick ? 'data-table-clickable' : ''}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key] ?? '-'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && onPageChange && (
        <div className="data-table-pagination">
          <div className="pagination-left">
            <span className="pagination-info">
              Page {meta.page} of {meta.totalPages} ({meta.total} records)
            </span>
            {onLimitChange && (
              <div className="pagination-size-select">
                <GlassSelect
                  value={String(meta.limit || 12)}
                  onChange={(val) => onLimitChange(Number(val))}
                  options={PAGE_SIZE_OPTIONS}
                />
              </div>
            )}
          </div>
          <div className="pagination-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!meta.hasPrevPage}
              onClick={() => onPageChange(meta.page - 1)}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!meta.hasNextPage}
              onClick={() => onPageChange(meta.page + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
