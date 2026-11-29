import { useState } from 'react';
import { Crosshair, MapPin } from 'lucide-react';

interface WardPreset {
  ward: string;
  address: string;
  latitude: number;
  longitude: number;
  xPercent: number;
  yPercent: number;
}

export const WARD_PRESETS: WardPreset[] = [
  {
    ward: 'Ward 14 — Indiranagar East',
    address: '12th Main Road, Indiranagar East',
    latitude: 12.9718,
    longitude: 77.6412,
    xPercent: 72,
    yPercent: 34,
  },
  {
    ward: 'Ward 08 — Central Market',
    address: 'Central Market Avenue, Metro Pillar 18',
    latitude: 12.9784,
    longitude: 77.5916,
    xPercent: 34,
    yPercent: 28,
  },
  {
    ward: 'Ward 22 — Lakeview Residency',
    address: 'Lakeview Residency Road, Block C',
    latitude: 12.9352,
    longitude: 77.6245,
    xPercent: 60,
    yPercent: 74,
  },
  {
    ward: 'Ward 03 — Civic Secretariat Zone',
    address: 'Vidhana Boulevard & North Cross',
    latitude: 12.9791,
    longitude: 77.5913,
    xPercent: 24,
    yPercent: 54,
  },
];

interface WardMapPickerProps {
  latitude: number;
  longitude: number;
  ward: string;
  interactive?: boolean;
  onSelectCoordinates?: (coords: {
    latitude: number;
    longitude: number;
    ward?: string;
    addressHint?: string;
  }) => void;
}

function coordsToPin(lat: number, lng: number) {
  // Map lat [12.92..13.00], lng [77.56..77.67] onto SVG [10..90]%
  const x = Math.min(90, Math.max(10, ((lng - 77.56) / 0.11) * 80 + 10));
  const y = Math.min(88, Math.max(12, 90 - ((lat - 12.92) / 0.08) * 76));
  return { x, y };
}

export function WardMapPicker({
  latitude,
  longitude,
  ward,
  interactive = false,
  onSelectCoordinates,
}: WardMapPickerProps) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const pin = coordsToPin(latitude, longitude);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onSelectCoordinates) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const relY = ((e.clientY - rect.top) / rect.height) * 100;

    const clampedX = Math.min(92, Math.max(8, relX));
    const clampedY = Math.min(90, Math.max(10, relY));
    const lng = Number((77.56 + ((clampedX - 10) / 80) * 0.11).toFixed(5));
    const lat = Number((12.92 + ((90 - clampedY) / 76) * 0.08).toFixed(5));

    setGeoMessage(`Map pin placed at ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    onSelectCoordinates({ latitude: lat, longitude: lng });
  };

  const handleUseDeviceGps = () => {
    if (!navigator.geolocation || !onSelectCoordinates) {
      setGeoMessage('Browser geolocation unavailable; select a ward preset or click the map.');
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setGeoMessage(`Live GPS captured (${lat}, ${lng})`);
        onSelectCoordinates({ latitude: lat, longitude: lng });
      },
      () => {
        setLocating(false);
        setGeoMessage('Location permission denied — using selected municipal ward coordinates.');
      },
      { timeout: 6000 }
    );
  };

  return (
    <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <MapPin className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
          <span className="font-medium truncate max-w-[220px]">{ward}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-600">
            {latitude.toFixed(4)}, {longitude.toFixed(4)}
          </span>
        </div>

        {interactive && (
          <button
            type="button"
            onClick={handleUseDeviceGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Crosshair className="w-3.5 h-3.5" />
            {locating ? 'Detecting GPS...' : 'Use Live GPS'}
          </button>
        )}
      </div>

      <div className="relative bg-slate-900">
        <svg
          viewBox="0 0 400 180"
          onClick={handleSvgClick}
          className={`w-full h-44 block ${interactive ? 'cursor-crosshair' : ''}`}
          role="img"
          aria-label={`Municipal GIS map centered on ${ward}`}
        >
          {/* Base city sector grid */}
          <rect width="400" height="180" fill="#0B1F3A" />
          <g stroke="#1E3A5F" strokeWidth="1">
            <line x1="0" y1="36" x2="400" y2="36" />
            <line x1="0" y1="72" x2="400" y2="72" />
            <line x1="0" y1="108" x2="400" y2="108" />
            <line x1="0" y1="144" x2="400" y2="144" />
            <line x1="80" y1="0" x2="80" y2="180" />
            <line x1="160" y1="0" x2="160" y2="180" />
            <line x1="240" y1="0" x2="240" y2="180" />
            <line x1="320" y1="0" x2="320" y2="180" />
          </g>

          {/* Major arterial corridors */}
          <path d="M 20 140 Q 180 95 385 42" stroke="#164E63" strokeWidth="5" fill="none" />
          <path d="M 110 10 L 145 170" stroke="#164E63" strokeWidth="4" fill="none" />
          <path d="M 255 15 L 280 172" stroke="#1E3A5F" strokeWidth="3" fill="none" />

          {/* Ward boundaries */}
          <polygon
            points="30,22 175,18 190,92 40,96"
            fill="#0F294A"
            fillOpacity="0.65"
            stroke="#0891B2"
            strokeOpacity="0.35"
            strokeDasharray="4 3"
          />
          <polygon
            points="195,20 365,24 358,108 198,96"
            fill="#0F294A"
            fillOpacity="0.5"
            stroke="#0891B2"
            strokeOpacity="0.35"
            strokeDasharray="4 3"
          />
          <polygon
            points="155,100 340,112 330,165 140,162"
            fill="#0F294A"
            fillOpacity="0.55"
            stroke="#0891B2"
            strokeOpacity="0.35"
            strokeDasharray="4 3"
          />

          <text x="48" y="38" fill="#94A3B8" fontSize="8" fontFamily="Public Sans, sans-serif">
            WARD 08 · CENTRAL MARKET
          </text>
          <text x="210" y="38" fill="#94A3B8" fontSize="8" fontFamily="Public Sans, sans-serif">
            WARD 14 · INDIRANAGAR EAST
          </text>
          <text x="172" y="152" fill="#94A3B8" fontSize="8" fontFamily="Public Sans, sans-serif">
            WARD 22 · LAKEVIEW
          </text>

          {/* Active Location Marker */}
          <g transform={`translate(${(pin.x / 100) * 400}, ${(pin.y / 100) * 180})`}>
            <circle r="14" fill="#06B6D4" fillOpacity="0.22" />
            <circle r="6" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        </svg>

        {interactive && (
          <div className="px-3 py-1.5 bg-slate-950/90 text-[11px] text-slate-300 flex items-center justify-between gap-2">
            <span>{geoMessage || 'Click anywhere on the municipal ward map to adjust GPS pin.'}</span>
          </div>
        )}
      </div>

      {interactive && onSelectCoordinates && (
        <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-1.5">
          {WARD_PRESETS.map((preset) => (
            <button
              key={preset.ward}
              type="button"
              onClick={() => {
                setGeoMessage(`Selected ${preset.ward}`);
                onSelectCoordinates({
                  latitude: preset.latitude,
                  longitude: preset.longitude,
                  ward: preset.ward,
                  addressHint: preset.address,
                });
              }}
              className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ward === preset.ward
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-500'
              }`}
            >
              {preset.ward.split('—')[0].trim()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
