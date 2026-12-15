import { Search, RotateCcw } from 'lucide-react';
import { GlassSelect } from './GlassSelect';
import './FilterBar.css';

export function FilterBar({
  searchValue = '',
  onSearchChange = null,
  searchPlaceholder = 'Search...',
  filters = [],
  onReset = null,
  actions = null,
}) {
  return (
    <div className="filter-bar">
      <div className="filter-bar-inputs">
        {onSearchChange && (
          <div className="filter-search-box">
            <Search size={15} className="filter-search-icon" />
            <input
              type="text"
              className="form-input filter-search-input"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
            />
          </div>
        )}

        {filters.map((f) => {
          if (f.type === 'date') {
            return (
              <input
                key={f.key}
                type="date"
                className="form-input filter-control"
                value={f.value || ''}
                onChange={(e) => f.onChange(e.target.value)}
                title={f.label}
              />
            );
          }

          const allLabel = f.placeholder || `All ${f.label}`;
          const normalized = [
            { value: '', label: allLabel },
            ...(f.options || []).map((opt) =>
              typeof opt === 'string' ? { value: opt, label: opt } : opt
            ),
          ];

          return (
            <div key={f.key} className="filter-control">
              <GlassSelect
                value={f.value || ''}
                onChange={f.onChange}
                options={normalized}
                placeholder={allLabel}
              />
            </div>
          );
        })}

        {onReset && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {actions && <div className="filter-bar-actions">{actions}</div>}
    </div>
  );
}
