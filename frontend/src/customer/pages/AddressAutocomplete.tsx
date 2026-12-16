import { useEffect, useRef, useState } from 'react';
import { MapPin, Loader2, Search } from 'lucide-react';
import { locationsApi } from '../../lib/api';

export type AddressSelection = {
  formatted: string;
  addressLine: string;
  city: string;
  state: string;
  country: string;
  lat: number | null;
  lon: number | null;
  raw: Record<string, unknown>;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSelect: (sel: AddressSelection) => void;
  apiKey: string;
  customOptions?: string[];
};

type Feature = {
  properties: {
    formatted?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    country?: string;
    lat?: number;
    lon?: number;
    place_id?: string;
    [k: string]: unknown;
  };
};

const IBADAN = { lon: 3.947, lat: 7.3775 };

export function AddressAutocomplete({ value, onChange, onSelect, apiKey, customOptions = [] }: Props) {
  const [suggestions, setSuggestions] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = value.trim();
    if (q.length < 3 || !apiKey || quotaExhausted) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&filter=countrycode:ng&bias=proximity:${IBADAN.lon},${IBADAN.lat}&limit=20&lang=en&apiKey=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (res.status === 429) { setQuotaExhausted(true); setError('Address search is temporarily unavailable. You can type your address manually.'); setSuggestions([]); return; }
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const data = await res.json();
        setSuggestions(Array.isArray(data.features) ? data.features : []);
        setOpen(true);
      } catch (err) {
        setError('Could not reach the address service. You can type your address manually.');
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [value, apiKey, quotaExhausted]);

  const [savedLocations, setSavedLocations] = useState<{ formatted: string; city?: string | null; state?: string | null; country?: string | null; lat?: number | null; lon?: number | null }[]>([]);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) { setSavedLocations([]); return; }
    const t = setTimeout(async () => {
      try {
        const rows = await locationsApi.search(q);
        setSavedLocations(rows);
      } catch { setSavedLocations([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [value]);

  const handleSelect = (sel: AddressSelection) => {
    onSelect(sel);
    void locationsApi.save({ formatted: sel.formatted, addressLine: sel.addressLine, city: sel.city, state: sel.state, country: sel.country, lat: sel.lat, lon: sel.lon }).catch(() => {});
    setOpen(false);
    setSuggestions([]);
  };

  const pickFeature = (f: Feature) => {
    const p = f.properties;
    handleSelect({
      formatted: p.formatted || p.address_line1 || value,
      addressLine: p.address_line1 || p.formatted || value,
      city: p.city || '',
      state: p.state || '',
      country: p.country || 'Nigeria',
      lat: typeof p.lat === 'number' ? p.lat : null,
      lon: typeof p.lon === 'number' ? p.lon : null,
      raw: p,
    });
  };

  const filteredCustom = customOptions.filter((o) => o.toLowerCase().includes(value.trim().toLowerCase()) && value.trim().length >= 1);

  return (
    <div className="geoapify-wrap" ref={containerRef}>
      <div className="searchbox" style={{ width: '100%' }}>
        <Search size={16} />
        <input
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          placeholder="Start typing your street, hostel or landmark…"
          autoComplete="off"
        />
        {loading && <Loader2 size={16} className="geoapify-spinner" />}
      </div>
      {open && (filteredCustom.length > 0 || savedLocations.length > 0 || suggestions.length > 0) && (
        <ul className="geoapify-list">
          {filteredCustom.map((opt, i) => (
            <li key={`custom-${i}`}>
              <button type="button" onClick={() => {
                handleSelect({ formatted: opt, addressLine: opt, city: 'Ibadan', state: 'Oyo', country: 'Nigeria', lat: null, lon: null, raw: { custom: true } });
              }}>
                <MapPin size={14} />
                <span>{opt} <small style={{ color: '#85877d' }}>(saved location)</small></span>
              </button>
            </li>
          ))}
          {savedLocations.map((s, i) => (
            <li key={`saved-${i}`}>
              <button type="button" onClick={() => handleSelect({ formatted: s.formatted, addressLine: s.formatted, city: s.city || '', state: s.state || '', country: s.country || 'Nigeria', lat: s.lat ?? null, lon: s.lon ?? null, raw: { saved: true } })}>
                <MapPin size={14} />
                <span>{s.formatted} <small style={{ color: '#85877d' }}>(previously used)</small></span>
              </button>
            </li>
          ))}
          {suggestions.map((f, i) => (
            <li key={i}>
              <button type="button" onClick={() => pickFeature(f)}>
                <MapPin size={14} />
                <span>{f.properties.formatted || f.properties.address_line1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && !loading && filteredCustom.length === 0 && savedLocations.length === 0 && suggestions.length === 0 && value.trim().length >= 3 && !error && (
        <div className="geoapify-empty">No suggestions found — your typed address "{value.trim()}" will be saved.</div>
      )}
      {error && <div className="geoapify-error">{error}</div>}
    </div>
  );
}
