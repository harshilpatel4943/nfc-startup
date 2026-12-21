import React from 'react';

interface MaharajaBadgeProps {
  className?: string;
  size?: 'sm' | 'md';
  label?: string;
}

export const MaharajaBadge: React.FC<MaharajaBadgeProps> = ({ className = '', size = 'sm', label = 'MAHARAJA SPECIAL' }) => {
  return (
    <div className={`inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-[var(--brand-strong)]/40 via-[var(--brand-primary)]/30 to-[var(--brand-strong)]/40 border border-[var(--brand-accent)]/60 text-[var(--brand-accent)] font-sans font-bold uppercase tracking-widest shadow-sm ${size === 'sm' ? 'text-[9px]' : 'text-xs'} ${className}`}>
      {/* Royal Crown Seal SVG Icon */}
      <svg className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 16L3 5L8.5 9L12 3L15.5 9L21 5L19 16H5Z" fill="currentColor" opacity="0.9" />
        <path d="M4 18H20V20H4V18Z" fill="currentColor" />
        <circle cx="12" cy="7" r="1" fill="var(--brand-highlight)" />
      </svg>
      <span className="font-semibold tracking-[0.15em] text-[var(--brand-highlight)]">{label}</span>
    </div>
  );
};
