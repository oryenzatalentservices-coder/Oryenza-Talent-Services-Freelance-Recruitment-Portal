import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2 } from 'lucide-react';

const INDIAN_CITIES = [
  { main: 'Mumbai, Maharashtra', sub: '400001 / 400051 / 400069' },
  { main: 'Navi Mumbai, Maharashtra', sub: '400703 / 400705' },
  { main: 'Thane, Maharashtra', sub: '400601 / 400604' },
  { main: 'Pune, Maharashtra', sub: '411001 / 411014 / 411057' },
  { main: 'Nagpur, Maharashtra', sub: '440001' },
  { main: 'Nashik, Maharashtra', sub: '422001' },
  { main: 'Surat, Gujarat', sub: '395006 / 395007 / 395001' },
  { main: 'Ahmedabad, Gujarat', sub: '380009 / 380015 / 380054' },
  { main: 'Vadodara, Gujarat', sub: '390001 / 390007' },
  { main: 'Rajkot, Gujarat', sub: '360001 / 360005' },
  { main: 'Gandhinagar, Gujarat', sub: '382010' },
  { main: 'Vapi, Gujarat', sub: '396191' },
  { main: 'Ankleshwar, Gujarat', sub: '393001' },
  { main: 'Bharuch, Gujarat', sub: '392001' },
  { main: 'Bengaluru, Karnataka', sub: '560001 / 560034 / 560103' },
  { main: 'Mysuru, Karnataka', sub: '570001' },
  { main: 'Hyderabad, Telangana', sub: '500032 / 500081' },
  { main: 'Chennai, Tamil Nadu', sub: '600001 / 600096' },
  { main: 'Coimbatore, Tamil Nadu', sub: '641001' },
  { main: 'Kochi, Kerala', sub: '682030' },
  { main: 'Thiruvananthapuram, Kerala', sub: '695001' },
  { main: 'New Delhi, Delhi', sub: '110001 / 110019' },
  { main: 'Gurugram, Haryana', sub: '122001 / 122002' },
  { main: 'Noida, Uttar Pradesh', sub: '201301 / 201309' },
  { main: 'Ghaziabad, Uttar Pradesh', sub: '201001' },
  { main: 'Lucknow, Uttar Pradesh', sub: '226001' },
  { main: 'Jaipur, Rajasthan', sub: '302001 / 302017' },
  { main: 'Udaipur, Rajasthan', sub: '313001' },
  { main: 'Kolkata, West Bengal', sub: '700001 / 700091' },
  { main: 'Indore, Madhya Pradesh', sub: '452001' },
  { main: 'Bhopal, Madhya Pradesh', sub: '462001' },
  { main: 'Chandigarh, Punjab', sub: '160017' },
  { main: 'Mohali, Punjab', sub: '160055' },
  { main: 'Bhubaneswar, Odisha', sub: '751001' },
  { main: 'Visakhapatnam, Andhra Pradesh', sub: '530001' },
  { main: 'Panaji, Goa', sub: '403001' }
];

export default function LocationAutocomplete({
  value = '',
  onChange,
  placeholder = 'Search city or 6-digit pincode (e.g. Mumbai or 395006)'
}) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const q = String(value || '').trim();
    const qLower = q.toLowerCase();

    const localMatches = !q
      ? INDIAN_CITIES.slice(0, 6).map((c) => ({ label: c.main, main: c.main, sub: c.sub }))
      : INDIAN_CITIES.filter((c) => `${c.main} ${c.sub}`.toLowerCase().includes(qLower))
          .slice(0, 6)
          .map((c) => ({ label: c.main, main: c.main, sub: c.sub }));

    setSuggestions(localMatches);

    const isPincode = /^[1-9]\d{5}$/.test(q);
    if (!isPincode && q.length < 3) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const url = isPincode
          ? `https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`
          : `https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`;
        const res = await fetch(url, { signal: controller.signal }).then((r) => r.json());
        const postOffices = Array.isArray(res) && res[0]?.Status === 'Success' ? (res[0].PostOffice || []) : [];

        const mapped = [];
        const seen = new Set();

        if (isPincode && postOffices.length > 0) {
          const first = postOffices[0];
          const cityState = `${first.District || first.Name}, ${first.State}`;
          mapped.push({ label: `${q} ${cityState}`, main: q, sub: cityState });
          seen.add(cityState.toLowerCase());
        } else if (!isPincode) {
          // Keep top local city match first
          for (const lm of localMatches) {
            if (!seen.has(lm.label.toLowerCase())) {
              seen.add(lm.label.toLowerCase());
              mapped.push(lm);
            }
          }
        }

        for (const po of postOffices.slice(0, 8)) {
          const pin = po.Pincode || q;
          const parts = Array.from(new Set([po.Name, po.District, po.State].filter(Boolean)));
          const sub = parts.join(', ');
          const label = isPincode ? `${pin} ${sub}` : `${po.Name}, ${po.District}, ${po.State}`;
          if (!seen.has(label.toLowerCase())) {
            seen.add(label.toLowerCase());
            mapped.push({ label, main: isPincode ? pin : po.Name, sub: isPincode ? sub : `${po.District}, ${po.State} • ${pin}` });
          }
          if (mapped.length >= 7) break;
        }

        setSuggestions(mapped.length > 0 ? mapped : localMatches);
      } catch {
        setSuggestions(localMatches);
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full pl-10 pr-9 py-2.5 bg-white rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 outline-none transition-all border ${
            open
              ? 'border-[#2057e6] ring-4 ring-blue-50'
              : 'border-slate-300 focus:border-[#2057e6] focus:ring-4 focus:ring-blue-50'
          }`}
        />
        {loading && (
          <Loader2 className="w-3.5 h-3.5 text-[#2057e6] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {open && (suggestions.length > 0 || loading) && (
        <div className="mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-40 relative max-h-60 overflow-y-auto">
          {suggestions.length === 0 && loading ? (
            <div className="px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2057e6]" />
              <span>Searching locations...</span>
            </div>
          ) : (
            suggestions.map((item, idx) => (
              <button
                key={`${item.label}-${idx}`}
                type="button"
                onClick={() => {
                  onChange(item.label);
                  setOpen(false);
                }}
                className={`w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                  idx === 0 ? 'bg-slate-50 hover:bg-blue-50/70' : 'hover:bg-blue-50/50'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-bold text-slate-900 shrink-0">{item.main}</span>
                {item.sub && <span className="text-slate-500 truncate">{item.sub}</span>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
