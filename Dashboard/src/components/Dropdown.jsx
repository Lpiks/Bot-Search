// Src/components/Dropdown.jsx
import React, { useState, useRef, useEffect } from 'react';

export default function Dropdown({ value, onChange, options, label, icon }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value) || options[0];
  const isActive = value !== 'all' && value !== '';

  return (
    <div className="relative" ref={dropdownRef}>
      <label className={`block text-xs font-bold uppercase mb-2 ${isActive ? 'text-blue-400' : 'text-slate-500'}`}>{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full border rounded-xl p-3 text-sm text-left flex justify-between items-center transition-all outline-none shadow-sm ${
          isActive 
            ? 'bg-blue-500/10 border-blue-500/50 hover:border-blue-400 focus:border-blue-400 text-white shadow-[0_0_10px_rgba(59,130,246,0.15)]' 
            : 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 hover:border-slate-500 focus:border-accent text-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 truncate pr-4">
          {icon && <span className="opacity-70">{icon}</span>}
          <span className="font-medium truncate">{selectedOption?.label}</span>
        </div>
        <svg className={`shrink-0 w-4 h-4 transition-transform duration-300 ${isActive ? 'text-blue-400' : 'text-slate-400'} ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-20 w-full mt-2 bg-slate-800/95 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl overflow-hidden origin-top">
          <div className="max-h-60 overflow-y-auto">
            {options.map((opt, idx) => (
              <div
                key={idx}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`px-4 py-3 text-sm cursor-pointer transition-colors flex items-center ${
                  value === opt.value
                    ? 'bg-accent/20 text-blue-400 font-semibold border-l-2 border-accent'
                    : 'text-slate-300 hover:bg-slate-700/80 hover:text-white border-l-2 border-transparent'
                }`}
              >
                {opt.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
