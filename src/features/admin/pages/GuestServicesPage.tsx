import React from 'react';
import { ArrowRight, Bell, BookOpen, Flame, Gamepad2, Link2, MapPin, MessageSquareText, Star, Utensils, Wifi } from 'lucide-react';
import type { RestaurantSetup, GuestService } from '../../../data/restaurantSetup';
import type { AdminSection } from '../components/AdminLayout';

const serviceMeta: Record<string, { icon: React.ElementType; group: string }> = {
  menu: { icon: BookOpen, group: 'Menu' },
  staff: { icon: Bell, group: 'Table service' },
  feedback: { icon: MessageSquareText, group: 'Guest engagement' },
  wifi: { icon: Wifi, group: 'Guest utility' },
  reviews: { icon: Star, group: 'Guest engagement' },
  instagram: { icon: Link2, group: 'Social' },
  game: { icon: Gamepad2, group: 'Guest engagement' },
  popular: { icon: Flame, group: 'Menu' },
  contact: { icon: MapPin, group: 'Restaurant details' },
};

interface GuestServicesPageProps {
  setup: RestaurantSetup;
  onChange: (setup: RestaurantSetup) => void;
  onNavigate: (section: AdminSection) => void;
}

export const GuestServicesPage: React.FC<GuestServicesPageProps> = ({ setup, onChange, onNavigate }) => {
  const toggleService = (service: GuestService) => {
    const nextEnabled = !service.isEnabled;
    const services = setup.services.map((item) => {
      if (item.id === service.id) return { ...item, isEnabled: nextEnabled };
      if (service.id === 'menu' && !nextEnabled && item.id === 'popular') return { ...item, isEnabled: false };
      return item;
    });
    onChange({ ...setup, services });
  };
  const menuEnabled = setup.services.find((service) => service.id === 'menu')?.isEnabled ?? true;
  const visibleCount = setup.services.filter((service) => service.isEnabled && !(service.id === 'popular' && !menuEnabled)).length;

  return <div className="space-y-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><h2 className="text-xl font-bold">Guest services</h2><p className="mt-1 max-w-2xl text-sm text-[var(--admin-muted)]">Choose which cards and sections guests see. Publish changes to update the customer page.</p></div>
      <button type="button" onClick={() => onNavigate('settings')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm font-semibold hover:bg-[var(--admin-raised)]">Edit restaurant details <ArrowRight size={15} /></button>
    </div>
    <div className="flex items-center justify-between rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 text-sm"><span className="font-semibold">Sections visible to guests</span><span className="rounded-full bg-[var(--admin-emerald-bg)] px-3 py-1 text-xs font-bold text-[var(--admin-emerald-text)]">{visibleCount} of {setup.services.length} enabled</span></div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {setup.services.map((service) => {
        const meta = serviceMeta[service.id] ?? { icon: Utensils, group: 'Guest experience' };
        const Icon = meta.icon;
        const requiresMenu = service.id === 'popular' && !menuEnabled;
        const isVisible = service.isEnabled && !requiresMenu;
        return <article key={service.id} className={'rounded-2xl border bg-[var(--admin-surface)] p-5 transition-colors ' + (service.isEnabled ? 'border-[var(--admin-border)]' : 'border-[var(--admin-border)] opacity-75')}>
          <div className="flex items-start justify-between gap-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--admin-raised)] text-[var(--admin-accent)]"><Icon size={18} /></span><span className="rounded-full bg-[var(--admin-raised)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--admin-muted)]">{meta.group}</span></div>
          <h3 className="mt-4 font-bold">{service.name}</h3><p className="mt-1.5 min-h-10 text-sm leading-relaxed text-[var(--admin-muted)]">{service.description}</p>
          <div className="mt-4 flex items-center justify-between border-t border-[var(--admin-border)] pt-3"><span className={'text-xs font-semibold ' + (isVisible ? 'text-[var(--admin-emerald-text)]' : 'text-[var(--admin-muted)]')}>{requiresMenu ? 'Requires digital menu' : isVisible ? 'Visible to guests' : 'Hidden from guests'}</span>
            <button type="button" role="switch" aria-checked={isVisible} aria-label={(isVisible ? 'Hide ' : 'Show ') + service.name} disabled={requiresMenu} onClick={() => toggleService(service)} className={'relative inline-flex h-7 w-12 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ' + (isVisible ? 'bg-[var(--admin-primary)]' : 'bg-[var(--admin-switch-off)]')}><span className={'h-5 w-5 rounded-full bg-white shadow transition-transform ' + (isVisible ? 'translate-x-5' : 'translate-x-0')} /></button>
          </div>
        </article>;
      })}
    </div>
    <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-raised)] p-5"><h3 className="font-bold text-[var(--admin-text)]">How this works</h3><p className="mt-2 max-w-4xl text-sm leading-relaxed text-[var(--admin-muted)]">Choose the services your team offers, then publish. Guests submit requests and private feedback from an active table QR or NFC link. Use Preview in Tables & NFC to try the full table experience.</p></section>
  </div>;
};
