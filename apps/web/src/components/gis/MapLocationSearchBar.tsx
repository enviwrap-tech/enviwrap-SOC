import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { Plot } from '@enviwrap/shared-types';
import {
  MapSearchResult,
  getInstantMapSuggestions,
  searchMapAreas
} from '../../services/mapLocationSearch.js';

interface MapLocationSearchBarProps {
  existingPlots?: Plot[];
  onSelectLocation: (result: MapSearchResult) => void;
  onClearPin?: () => void;
  hasActivePin?: boolean;
  isTa?: boolean;
  compact?: boolean;
}

export const MapLocationSearchBar: React.FC<MapLocationSearchBarProps> = ({
  existingPlots = [],
  onSelectLocation,
  onClearPin,
  hasActivePin = false,
  isTa = false,
  compact = false
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MapSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const instant = getInstantMapSuggestions(trimmed, existingPlots);
    setResults(instant);

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      const merged = await searchMapAreas(trimmed, existingPlots, controller.signal);
      if (!controller.signal.aborted) {
        setResults(merged);
        setIsSearching(false);
      }
    }, 320);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, existingPlots]);

  const handleChoose = (item: MapSearchResult) => {
    setQuery(item.label);
    setIsOpen(false);
    onSelectLocation(item);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (results.length > 0) {
      handleChoose(results[0]);
      return;
    }
    setIsSearching(true);
    const found = await searchMapAreas(trimmed, existingPlots);
    setIsSearching(false);
    setResults(found);
    if (found.length > 0) {
      handleChoose(found[0]);
    } else {
      setIsOpen(true);
    }
  };

  return (
    <div ref={wrapperRef} className="relative flex-1 min-w-[220px]">
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => {
              if (query.trim() || results.length > 0) setIsOpen(true);
            }}
            onChange={e => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder={
              isTa
                ? 'ஊர், தாலுகா, பின்கோடு அல்லது Lat,Lng தேடுக (எ.கா. Annur, 641653)...'
                : compact
                ? 'Search village, town, pincode or lat, lng...'
                : 'Search village, taluk, road, pincode or lat, lng (e.g. Annur, Karumathampatti, 641653)...'
            }
            className={`w-full bg-white border border-slate-200 rounded-xl pl-8 pr-7 ${
              compact ? 'py-1.5' : 'py-2'
            } text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setIsOpen(false);
                if (onClearPin) onClearPin();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className={`px-3.5 ${
            compact ? 'py-1.5' : 'py-2'
          } rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap`}
        >
          {isSearching ? (isTa ? 'தேடுக...' : 'Searching...') : isTa ? 'செல்' : 'Go'}
        </button>

        {hasActivePin && onClearPin && (
          <button
            type="button"
            onClick={onClearPin}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium cursor-pointer whitespace-nowrap"
            title="Remove search marker"
          >
            {isTa ? 'பின் நீக்கு' : 'Clear Pin'}
          </button>
        )}
      </form>

      {isOpen && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-[700] max-h-64 overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-slate-500">
              {isSearching
                ? isTa
                  ? 'இடங்களைத் தேடுகிறது...'
                  : 'Searching locations across India...'
                : isTa
                ? 'முடிவுகள் இல்லை — வேறு ஊர் அல்லது Lat,Lng தட்டச்சு செய்யவும்.'
                : 'No matching area found. Try village name, pincode, or "11.238, 77.141".'}
            </div>
          ) : (
            results.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChoose(item)}
                className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50/60 flex items-start gap-2.5 cursor-pointer transition-colors"
              >
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{item.sublabel}</div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0 mt-0.5">
                  {item.lat.toFixed(3)}, {item.lng.toFixed(3)}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
