import { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

export type DateRange = { from: string; to: string } | null;

type DateRangePickerProps = {
  value: DateRange;
  onApply: (range: DateRange) => void;
  allowSingle?: boolean;
  showPresets?: boolean;
  placeholder?: string;
  align?: 'left' | 'right';
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseLocal = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addDays = (value: string, days: number) => {
  const d = parseLocal(value);
  d.setDate(d.getDate() + days);
  return iso(d);
};
const formatDay = (value: string) =>
  parseLocal(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

// Custom dark calendar popover. Supports a single date, a range, presets,
// Apply and Clear. Selection is drafted locally until Apply is pressed.
export function DateRangePicker({ value, onApply, allowSingle = false, showPresets = false, placeholder = 'Select dates', align = 'left' }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'single' | 'range'>(allowSingle ? 'single' : 'range');
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [view, setView] = useState(() => {
    const base = value?.from ? parseLocal(value.from) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const openPicker = () => {
    setDraftFrom(value?.from || '');
    setDraftTo(value?.to || value?.from || '');
    setMode(allowSingle && (!value || value.from === value.to) ? 'single' : 'range');
    if (value?.from) {
      const base = parseLocal(value.from);
      setView(new Date(base.getFullYear(), base.getMonth(), 1));
    }
    setOpen(true);
  };

  const cells = useMemo(() => {
    const year = view.getFullYear();
    const month = view.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leading = (first.getDay() + 6) % 7;
    const blanks = Array.from({ length: leading }, () => '');
    const days = Array.from({ length: daysInMonth }, (_, i) => iso(new Date(year, month, i + 1)));
    return [...blanks, ...days];
  }, [view]);

  const pickDay = (day: string) => {
    if (mode === 'single') {
      setDraftFrom(day);
      setDraftTo(day);
      return;
    }
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(day);
      setDraftTo('');
    } else if (day < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(day);
    } else {
      setDraftTo(day);
    }
  };

  const applyPreset = (from: string, to: string) => {
    setMode('range');
    setDraftFrom(from);
    setDraftTo(to);
    const base = parseLocal(from);
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
  };

  const today = iso(new Date());
  const presets: { label: string; from: string; to: string }[] = [
    { label: 'Today', from: today, to: today },
    { label: 'Yesterday', from: addDays(today, -1), to: addDays(today, -1) },
    { label: 'Last 7 days', from: addDays(today, -6), to: today },
    { label: 'Last 30 days', from: addDays(today, -29), to: today },
  ];

  const canApply = Boolean(draftFrom && (mode === 'single' || draftTo));
  const triggerLabel = !value
    ? placeholder
    : value.from === value.to
      ? formatDay(value.from)
      : `${formatDay(value.from)} – ${formatDay(value.to)}`;

  const shiftMonth = (delta: number) => setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));

  return (
    <div className="nk-date-picker">
      <button type="button" className="nk-date-picker__trigger" aria-expanded={open} onClick={() => (open ? setOpen(false) : openPicker())}>
        <CalendarDays size={17} />
        <span>{triggerLabel}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <>
          <div className="nk-date-picker__backdrop" onClick={() => setOpen(false)} />
          <div className={`nk-date-picker__panel nk-date-picker__panel--${align}`} role="dialog" aria-label="Choose dates">
            {allowSingle && (
              <div className="nk-date-picker__modes">
                <button type="button" className={mode === 'single' ? 'active' : ''} onClick={() => setMode('single')}>Specific date</button>
                <button type="button" className={mode === 'range' ? 'active' : ''} onClick={() => setMode('range')}>Date range</button>
              </div>
            )}
            {showPresets && (
              <div className="nk-date-picker__presets">
                {presets.map((p) => (
                  <button key={p.label} type="button" onClick={() => applyPreset(p.from, p.to)}>{p.label}</button>
                ))}
              </div>
            )}
            <div className="nk-date-picker__month">
              <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={16} /></button>
              <b>{MONTHS[view.getMonth()]} {view.getFullYear()}</b>
              <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight size={16} /></button>
            </div>
            <div className="nk-date-picker__grid nk-date-picker__weekdays">
              {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="nk-date-picker__grid">
              {cells.map((day, i) => {
                if (!day) return <span key={`blank-${i}`} />;
                const selected = day === draftFrom || day === draftTo;
                const inRange = mode === 'range' && draftFrom && draftTo && day > draftFrom && day < draftTo;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`${selected ? 'selected' : ''} ${inRange ? 'in-range' : ''}`}
                    onClick={() => pickDay(day)}
                  >
                    {Number(day.slice(8))}
                  </button>
                );
              })}
            </div>
            <div className="nk-date-picker__draft">
              {draftFrom ? (mode === 'single' || draftFrom === draftTo ? formatDay(draftFrom) : draftTo ? `${formatDay(draftFrom)} – ${formatDay(draftTo)}` : `From ${formatDay(draftFrom)} — pick an end date`) : 'Pick a date'}
            </div>
            <div className="nk-date-picker__actions">
              <button type="button" className="outline-btn" onClick={() => { onApply(null); setOpen(false); }}>Clear filter</button>
              <button
                type="button"
                className="primary-btn"
                disabled={!canApply}
                onClick={() => { onApply({ from: draftFrom, to: mode === 'single' ? draftFrom : draftTo }); setOpen(false); }}
              >
                Apply filter
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
