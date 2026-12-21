import React from 'react';
import { ArrowUpRight, Bell, BellRing, BookOpen, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, LayoutDashboard, Moon, Palette, Settings2, Store, Sun, Utensils, Wifi } from 'lucide-react';
import { getPageRestaurantSlug } from '../../../lib/restaurantCloud';
import type { GuestRequest } from '../../../data/restaurantSetup';

export type AdminSection = 'overview' | 'menu' | 'tables' | 'services' | 'inbox' | 'settings' | 'theme';

const navigation: { id: AdminSection; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'menu', label: 'Menu management', icon: Utensils },
  { id: 'tables', label: 'Tables & NFC', icon: Wifi },
  { id: 'services', label: 'Guest services', icon: ClipboardList },
  { id: 'inbox', label: 'Guest inbox', icon: Bell },
  { id: 'theme', label: 'Adjust theme', icon: Palette },
  { id: 'settings', label: 'Restaurant setup', icon: Settings2 },
];

interface AdminLayoutProps {
  section: AdminSection;
  onSectionChange: (section: AdminSection) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  notice: string;
  publishedAt: string | null;
  restaurantName: string;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasUnpublishedChanges: boolean;
  isPublishing: boolean;
  requestAlert: GuestRequest | null;
  onAcknowledgeRequest: (id: string) => void;
  acknowledgingRequestId: string | null;
  onViewRequestAlert: () => void;
  newRequestCount: number;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ section, onSectionChange, onSaveDraft, onPublish, notice, publishedAt, restaurantName, onSignOut, theme, onToggleTheme, hasUnpublishedChanges, isPublishing, requestAlert, onAcknowledgeRequest, acknowledgingRequestId, onViewRequestAlert, newRequestCount, children }) => {
  const title = navigation.find((item) => item.id === section)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-[var(--admin-canvas)] text-[var(--admin-text)] lg:flex">
      <aside className="hidden w-[248px] shrink-0 flex-col bg-[var(--admin-sidebar)] px-4 py-5 text-[var(--admin-sidebar-text)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
        <a href={`/?restaurant=${encodeURIComponent(getPageRestaurantSlug())}`} className="mb-8 flex items-center gap-3 rounded-xl px-2 py-1.5" aria-label="Open customer preview">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--admin-primary)] text-white"><Store size={20} /></span>
          <span className="min-w-0"><span className="block truncate font-display text-sm font-bold tracking-wide">{restaurantName}</span><span className="block text-[11px] text-[var(--admin-sidebar-accent)]">Restaurant workspace</span></span>
        </a>

        <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--admin-sidebar-muted)]">Workspace</div>
        <nav aria-label="Admin navigation" className="space-y-1">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => onSectionChange(id)} aria-current={section === id ? 'page' : undefined}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] ${section === id ? 'bg-[var(--admin-selected)] text-[var(--admin-sidebar-text)]' : 'text-[var(--admin-sidebar-text)] hover:bg-[var(--admin-surface)]/5 hover:text-white'}`}>
              <Icon size={17} aria-hidden="true" /><span>{label}</span>
              {id === 'inbox' && newRequestCount > 0 && <span className="ml-auto rounded-full bg-[var(--admin-primary)] px-2 py-0.5 text-[10px] font-bold text-white" aria-label={`${newRequestCount} new requests`}>{newRequestCount > 9 ? '9+' : newRequestCount}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border border-white/10 bg-[var(--admin-surface)]/[0.04] p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold"><span className="h-2 w-2 rounded-full bg-emerald-400" />Cloud workspace</div>
            <p className="text-[11px] leading-relaxed text-[var(--admin-sidebar-muted)]">Drafts and published content are synced for this restaurant.</p>
          </div>
          <a href={`/?restaurant=${encodeURIComponent(getPageRestaurantSlug())}`} className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm text-[var(--admin-sidebar-text)] hover:bg-[var(--admin-surface)]/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]">
            <span className="flex items-center gap-3"><ArrowUpRight size={17} />View customer page</span><BookOpen size={15} className="text-[var(--admin-sidebar-muted)]" />
          </a>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-[var(--admin-border)] bg-[var(--admin-surface)]/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--admin-accent)]"><Store size={14} /> {restaurantName} <ChevronDown size={13} /></div>
              <h1 className="mt-1 truncate text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto sm:gap-3">
              <button type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--admin-border)] px-3 text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] sm:text-sm">{theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}<span className="hidden sm:inline">{theme === 'light' ? 'Dark mode' : 'Light mode'}</span></button>
              <span className="hidden items-center gap-1.5 rounded-full bg-[var(--admin-emerald-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-emerald-text)] md:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Cloud connected</span>
              <a href={`/?restaurant=${encodeURIComponent(getPageRestaurantSlug())}&preview=1`} target="_blank" rel="noreferrer" className="hidden min-h-10 items-center gap-2 rounded-xl border border-[var(--admin-border)] px-3 text-sm font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] sm:inline-flex"><ArrowUpRight size={15} />Customer preview</a>
              <button type="button" onClick={onSaveDraft} className="min-h-10 rounded-xl border border-[var(--admin-border)] px-3 text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] sm:text-sm">Save draft</button>
              <button type="button" onClick={onPublish} disabled={isPublishing} aria-live="polite" className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:px-4 sm:text-sm ${hasUnpublishedChanges ? 'bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)]' : 'bg-[var(--admin-success-solid)] hover:bg-[var(--admin-success-solid)]'}`}>
                {isPublishing ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />Publishing…</> : notice.startsWith('Published.') ? <><CheckCircle2 size={15} />Published successfully</> : hasUnpublishedChanges ? <><span className="h-2 w-2 rounded-full bg-[var(--admin-brand-highlight)]" />Publish changes</> : 'Up to date'}
              </button>
              <button type="button" onClick={onSignOut} className="min-h-10 rounded-xl px-2 text-xs font-semibold text-[var(--admin-muted)] hover:bg-[var(--admin-raised)]">Sign out</button>
            </div>
          </div>
          <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            {navigation.map(({ id, label }) => <button key={id} type="button" onClick={() => onSectionChange(id)} aria-current={section === id ? 'page' : undefined} className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold ${section === id ? 'bg-[var(--admin-selected)] text-white' : 'bg-[var(--admin-raised)] text-[var(--admin-muted)]'}`}>{label}</button>)}
          </nav>
        </header>

        <main className="mx-auto max-w-[1440px] p-4 pb-16 sm:p-6 lg:p-8">
          {notice && <div role="status" aria-live="polite" className="mb-5 flex items-start gap-3 rounded-xl border border-[var(--admin-emerald-border)] bg-[var(--admin-emerald-bg)] px-4 py-3 text-sm text-[var(--admin-emerald-text)]"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--admin-emerald-text)]" aria-hidden="true" /><div><p className="font-bold">{notice.startsWith('Published.') ? 'Published successfully' : 'Saved successfully'}</p><p className="mt-0.5 font-medium">{notice}</p></div></div>}
          {publishedAt && <p className="mb-4 text-xs text-[var(--admin-muted)]">Last published {new Date(publishedAt).toLocaleString()}</p>}
          {children}
        </main>
        <footer className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 pb-8 text-xs text-[var(--admin-muted)] sm:px-6 lg:px-8"><CircleHelp size={14} />Restaurant data is synced online</footer>
      </div>
      {requestAlert && <aside role="status" aria-live="polite" aria-atomic="true" className="fixed right-4 top-24 z-[60] w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[0_18px_50px_rgba(33,29,25,0.2)] sm:right-6">
        <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--admin-raised)] text-[var(--admin-accent)]"><BellRing size={19} /></span><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-[var(--admin-accent)]">New guest request</p><p className="mt-1 truncate text-sm font-bold">{requestAlert.type} · Table {requestAlert.tableNumber}</p><p className="mt-1 text-xs text-[var(--admin-muted)]">A guest is waiting for your team.</p></div></div>
        <div className="mt-3 flex items-center justify-between gap-3"><button type="button" onClick={() => onAcknowledgeRequest(requestAlert.id)} disabled={acknowledgingRequestId === requestAlert.id} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--admin-primary)] px-3 text-xs font-bold text-white hover:bg-[var(--admin-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">{acknowledgingRequestId === requestAlert.id ? 'Removing…' : 'OK'} <Check size={14} /></button><button type="button" onClick={onViewRequestAlert} className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold text-[var(--admin-muted)] hover:bg-[var(--admin-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]">Open inbox <ArrowUpRight size={14} /></button></div>
      </aside>}
    </div>
  );
};
