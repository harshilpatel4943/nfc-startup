import { getPageRestaurantSlug } from '../../../lib/restaurantCloud';
import React from 'react';
import { ArrowRight, Bell, BookOpen, CheckCircle2, Clock3, MessageSquareText, Utensils, Wifi } from 'lucide-react';
import type { RestaurantSetup, GuestFeedback, GuestRequest } from '../../../data/restaurantSetup';
import type { AdminSection } from '../components/AdminLayout';

interface OverviewPageProps {
  setup: RestaurantSetup;
  requests: GuestRequest[];
  feedback: GuestFeedback[];
  onNavigate: (section: AdminSection) => void;
}

const MiniStat: React.FC<{ label: string; value: string | number; detail: string; icon: React.ElementType; tone: string }> = ({ label, value, detail, icon: Icon, tone }) => (
  <article className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[0_1px_2px_rgba(30,25,20,0.03)] sm:p-5">
    <div className="flex items-start justify-between"><span className="text-sm font-medium text-[var(--admin-muted)]">{label}</span><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon size={17} /></span></div>
    <div className="mt-4 text-3xl font-bold tracking-tight">{value}</div><p className="mt-1 text-xs text-[var(--admin-muted)]">{detail}</p>
  </article>
);

export const OverviewPage: React.FC<OverviewPageProps> = ({ setup, requests, feedback, onNavigate }) => {
  const openRequests = requests.length;
  const newFeedback = feedback.filter((entry) => entry.status === 'New').length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-[var(--admin-sidebar)] p-5 text-white sm:flex-row sm:items-center sm:p-7">
        <div><div className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--admin-sidebar-accent)]">Welcome back</div><h2 className="mt-2 text-2xl font-bold">{setup.restaurant.name} is ready for service</h2><p className="mt-1 max-w-xl text-sm text-[var(--admin-sidebar-muted)]">Manage your menu, table links, and guest experience from one place.</p></div>
        <a href={'/?restaurant='+encodeURIComponent(getPageRestaurantSlug())+'&preview=1'} target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--admin-brand-highlight)] px-4 text-sm font-bold text-[var(--admin-on-highlight)] hover:bg-[var(--admin-brand-highlight)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><BookOpen size={16} />Open guest preview</a>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Restaurant overview">
        <MiniStat label="Menu items" value={setup.menuItems.length} detail={`${setup.menuItems.filter((item) => item.isAvailable).length} currently available`} icon={Utensils} tone="bg-orange-50 text-orange-700" />
        <MiniStat label="Active table links" value={setup.tables.filter((table) => table.isActive).length} detail="Ready for NFC or QR tags" icon={Wifi} tone="bg-blue-50 text-blue-700" />
        <MiniStat label="Open service requests" value={openRequests} detail="Requests expire after five minutes" icon={Bell} tone="bg-[var(--admin-amber-bg)] text-[var(--admin-amber-text)]" />
        <MiniStat label="Feedback to review" value={newFeedback} detail={`${feedback.length} feedback entries received`} icon={MessageSquareText} tone="bg-violet-50 text-violet-700" />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-bold">Guest experience services</h3><p className="mt-1 text-sm text-[var(--admin-muted)]">What diners can access from your NFC page.</p></div><button type="button" onClick={() => onNavigate('services')} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[var(--admin-accent)] hover:bg-[var(--admin-raised)]">Manage <ArrowRight size={14} /></button></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {setup.services.map((service) => <div key={service.id} className="flex gap-3 rounded-xl bg-[var(--admin-raised)] p-3.5"><span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${service.isEnabled ? 'bg-emerald-500' : 'bg-[var(--admin-switch-off)]'}`} /><div><div className="text-sm font-semibold">{service.name}</div><p className="mt-1 text-xs leading-relaxed text-[var(--admin-muted)]">{service.description}</p></div></div>)}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 sm:p-6">
          <div><h3 className="text-base font-bold">Recent guest activity</h3><p className="mt-1 text-sm text-[var(--admin-muted)]">Current requests and guest feedback.</p></div>
          <div className="mt-5 space-y-3">
            {requests.slice(0, 3).map((request) => <div key={request.id} className="flex items-center gap-3 rounded-xl border border-[var(--admin-border)] p-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--admin-raised)] text-[var(--admin-accent)]"><Bell size={16} /></span><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{request.type} <span className="font-normal text-[var(--admin-muted)]">· Table {request.tableNumber}</span></div><div className="mt-0.5 text-xs text-[var(--admin-muted)]">{request.createdAt}</div></div></div>)}
            {!requests.length && <p className="rounded-xl bg-[var(--admin-raised)] p-4 text-sm text-[var(--admin-muted)]">Guest requests will appear here.</p>}
          </div>
          <button type="button" onClick={() => onNavigate('inbox')} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-bold text-[var(--admin-accent)] hover:underline">Open guest inbox <ArrowRight size={15} /></button>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--admin-raised)] px-3.5 py-3 text-xs text-[var(--admin-muted)]"><Clock3 size={15} />Guest requests are removed automatically after five minutes.</div>
        </section>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <button type="button" onClick={() => onNavigate('menu')} className="flex min-h-24 items-center justify-between rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-left hover:border-[var(--admin-border)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]"><span className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-700"><Utensils size={20} /></span><span><span className="block font-bold">Update the menu</span><span className="mt-1 block text-sm text-[var(--admin-muted)]">Edit prices, descriptions, and availability</span></span></span><ArrowRight size={18} className="text-[var(--admin-accent)]" /></button>
        <button type="button" onClick={() => onNavigate('tables')} className="flex min-h-24 items-center justify-between rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-left hover:border-[var(--admin-border)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]"><span className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><CheckCircle2 size={20} /></span><span><span className="block font-bold">Set up table links</span><span className="mt-1 block text-sm text-[var(--admin-muted)]">Create one guest link for each table</span></span></span><ArrowRight size={18} className="text-[var(--admin-accent)]" /></button>
      </div>
    </div>
  );
};
