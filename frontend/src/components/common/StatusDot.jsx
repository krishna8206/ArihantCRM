import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { STATUS_COLOR_MAP, resolveStatusColor } from '../../utils/statusColors';
import './StatusDot.css';

export function StatusDot({
  status = '',
  size = 'md',
  showLabel = false,
  color = null,
  options = [],
  onChange = null,
  title = null,
}) {
  const [open, setOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 0, bottom: 'auto', left: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const resolved = resolveStatusColor(status, color);
  const isInteractive = typeof onChange === 'function' && Array.isArray(options) && options.length > 0;
  const tooltip = title || status || resolved.label;

  useEffect(() => {
    if (!open) return undefined;

    function updatePosition() {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 195;
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
      const clampedLeft = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - menuWidth - 12)
      );

      setPopoverPos({
        top: openUpward ? 'auto' : `${rect.bottom + 6}px`,
        bottom: openUpward ? `${window.innerHeight - rect.top + 6}px` : 'auto',
        left: `${clampedLeft}px`,
        maxHeight: `${Math.max(120, Math.min(260, openUpward ? spaceAbove : spaceBelow))}px`,
      });
    }

    updatePosition();

    function handleOutsideClick(e) {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleEscape(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  const dotStyle = {
    '--status-dot-color': resolved.hex,
    '--status-dot-ring': resolved.ring,
  };

  if (!isInteractive) {
    return (
      <span
        className={`status-dot-wrap ${showLabel ? 'status-dot-with-label' : ''}`}
        title={tooltip}
        aria-label={tooltip}
      >
        <span className={`status-dot status-dot-${size}`} style={dotStyle} />
        {showLabel && <span className="status-dot-label">{status || '-'}</span>}
      </span>
    );
  }

  return (
    <span className="status-dot-wrap status-dot-interactive-wrap">
      <button
        ref={triggerRef}
        type="button"
        className={`status-dot-trigger ${showLabel ? 'status-dot-with-label' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title={`${tooltip} (click to change)`}
        aria-label={`${tooltip} (click to change)`}
        aria-expanded={open}
      >
        <span className={`status-dot status-dot-${size}`} style={dotStyle} />
        {showLabel && <span className="status-dot-label">{status || '-'}</span>}
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="status-dot-popover"
            role="menu"
            style={{
              top: popoverPos.top,
              bottom: popoverPos.bottom,
              left: popoverPos.left,
              maxHeight: popoverPos.maxHeight,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {options.map((opt) => {
              const optValue = typeof opt === 'string' ? opt : opt.value;
              const optLabel = typeof opt === 'string' ? opt : opt.label;
              const optColor = resolveStatusColor(optValue);
              const active = optValue === status;
              return (
                <button
                  key={optValue}
                  type="button"
                  role="menuitem"
                  className={`status-dot-option ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setOpen(false);
                    if (!active) onChange(optValue);
                  }}
                >
                  <span
                    className="status-dot status-dot-sm"
                    style={{
                      '--status-dot-color': optColor.hex,
                      '--status-dot-ring': optColor.ring,
                    }}
                  />
                  <span>{optLabel}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </span>
  );
}

export function StatusDotLegend({ items = null }) {
  const legendItems = items || [
    { key: 'neutral', label: 'Enquiry / Pending' },
    { key: 'info', label: 'WIP / Sent' },
    { key: 'warning', label: 'Purchase / Half' },
    { key: 'danger', label: 'Critical / Delayed' },
    { key: 'success', label: 'Ready / Done' },
  ];

  return (
    <div className="status-dot-legend" aria-label="Status color legend">
      {legendItems.map((item) => {
        const token = STATUS_COLOR_MAP[item.key] || STATUS_COLOR_MAP.neutral;
        return (
          <span key={item.key} className="status-dot-legend-item">
            <span
              className="status-dot status-dot-sm"
              style={{
                '--status-dot-color': token.hex,
                '--status-dot-ring': token.ring,
              }}
            />
            <span>{item.label}</span>
          </span>
        );
      })}
    </div>
  );
}
