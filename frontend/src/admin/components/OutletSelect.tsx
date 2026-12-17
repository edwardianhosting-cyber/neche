import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

type OutletSelectProps = {
  value: string;
  onChange: (value: string) => void;
  outlets: string[];
  label?: string;
  className?: string;
  disabled?: boolean;
};

// Custom dark-themed outlet dropdown (not a native <select>).
// Options always include "All outlets" plus every outlet name supplied.
export function OutletSelect({ value, onChange, outlets, label = 'VIEW PERFORMANCE FOR', className = '', disabled = false }: OutletSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => ['All outlets', ...Array.from(new Set(outlets.map((o) => o.trim()).filter((o) => o && o !== 'All outlets')))],
    [outlets]
  );

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`nk-outlet-select ${className}`} ref={ref}>
      <button type="button" className="nk-outlet-select__trigger" aria-expanded={open} aria-haspopup="listbox" disabled={disabled} onClick={() => setOpen((v) => !v)}>
        <span><small>{label}</small><b>{value || 'All outlets'}</b></span>
        <ChevronDown size={17} className="nk-outlet-select__chevron" />
      </button>
      {open && !disabled && (
        <div className="nk-outlet-select__menu" role="listbox">
          {options.map((o) => (
            <button
              key={o}
              type="button"
              role="option"
              aria-selected={value === o}
              className={value === o ? 'selected' : ''}
              onClick={() => { onChange(o); setOpen(false); }}
            >
              <span>{o}</span>
              {value === o && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
