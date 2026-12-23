import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import './GlassSelect.css';

export function GlassSelect({
  value = '',
  onChange,
  options = [],
  placeholder = 'Select...',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({
    top: 0,
    bottom: 'auto',
    left: 0,
    width: 180,
    maxHeight: 280,
  });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedOptions = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return undefined;

    function updatePosition() {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;

      setMenuPos({
        top: openUpward ? 'auto' : `${rect.bottom + 6}px`,
        bottom: openUpward ? `${window.innerHeight - rect.top + 6}px` : 'auto',
        left: `${rect.left}px`,
        width: `${Math.max(rect.width, 190)}px`,
        maxHeight: `${Math.max(120, Math.min(280, openUpward ? spaceAbove : spaceBelow))}px`,
      });
    }

    updatePosition();

    function handleClickOutside(e) {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        className={`glass-select-trigger ${open ? 'glass-select-open' : ''} ${className}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={!selectedOption ? 'glass-select-placeholder' : ''}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={15} className="glass-select-chevron" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="glass-select-menu"
            style={{
              top: menuPos.top,
              bottom: menuPos.bottom,
              left: menuPos.left,
              minWidth: menuPos.width,
              maxHeight: menuPos.maxHeight,
            }}
          >
            {normalizedOptions.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`glass-select-option ${
                    isSelected ? 'glass-select-option-active' : ''
                  }`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={14} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
