import React, { useState } from 'react';
import { ArrowUpRight, Copy, Link2, Plus, QrCode, Wifi } from 'lucide-react';
import type { RestaurantSetup } from '../../../data/restaurantSetup';
import { getPageRestaurantSlug } from '../../../lib/restaurantCloud';

interface TablesPageProps { setup: RestaurantSetup; onChange: (setup: RestaurantSetup) => void }

export const TablesPage: React.FC<TablesPageProps> = ({ setup, onChange }) => {
  const maxTables = setup.tableLimit;
  const atLimit = setup.tables.length >= maxTables;
  const [notice, setNotice] = useState('');
  const addTable = () => {
    if (setup.tables.length >= maxTables) return;
    const existingNumbers = new Set(setup.tables.map((table) => table.number));
    const number = Number.isFinite(maxTables)
      ? Array.from({ length: maxTables }, (_, index) => index + 1).find((candidate) => !existingNumbers.has(candidate))
      : Math.max(0, ...existingNumbers) + 1;
    if (!number) return;
    onChange({ ...setup, tables: [...setup.tables, { id: `table-${number}-${Date.now()}`, number, isActive: true }] });
    setNotice(`Table ${number} added. Publish changes to activate its link.`);
  };
  const removeTable = (table: RestaurantSetup['tables'][number]) => {
    if (!window.confirm('Remove table '+table.number+'? Publishing will permanently retire its current QR/NFC link.')) return;
    onChange({...setup,tables:setup.tables.filter(item=>item.id!==table.id)});
    setNotice('Table '+table.number+' removed from this draft. Publish to retire its link.');
  };
  const toggleTable = (id: string) => {
    const table = setup.tables.find((item) => item.id === id);
    if (!table) return;
    const nextActive = !table.isActive;
    onChange({ ...setup, tables: setup.tables.map((item) => item.id === id ? { ...item, isActive: nextActive } : item) });
    setNotice(`Table ${table.number} will be ${nextActive ? 'online' : 'offline'} after you publish changes.`);
  };
  const tableUrl = (table: RestaurantSetup['tables'][number]) => table.accessToken
    ? `${window.location.origin}/?restaurant=${encodeURIComponent(getPageRestaurantSlug())}&table=${table.number}&token=${encodeURIComponent(table.accessToken)}`
    : '';
  const copyLink = async (table: RestaurantSetup['tables'][number]) => {
    if (!table.accessToken) { setNotice(`Table ${table.number} needs one publish and refresh before its secure link is available.`); return; }
    try { await navigator.clipboard.writeText(tableUrl(table)); setNotice(`Table ${table.number} link copied.`); }
    catch { setNotice('Clipboard access is unavailable. Open the preview link and copy it from the address bar.'); }
  };

  return <div className="space-y-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 className="text-xl font-bold">Tables & NFC links</h2><p className="mt-1 max-w-2xl text-sm text-[var(--admin-muted)]">{Number.isFinite(maxTables) ? setup.restaurant.name + ' can use up to ' + maxTables + ' table links. ' : ''}Pause a table to take its QR/NFC link offline; publish changes to apply them.</p><p className="mt-2 text-xs font-semibold text-[var(--admin-muted)]">{Number.isFinite(maxTables) ? `${setup.tables.length} of ${maxTables} table tags configured` : `${setup.tables.length} table tags configured`} · {setup.tables.filter((table) => table.isActive).length} online</p></div><button type="button" onClick={addTable} disabled={atLimit} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-primary)] px-4 text-sm font-bold text-white hover:bg-[var(--admin-primary-hover)] disabled:cursor-not-allowed disabled:bg-[var(--admin-raised)] disabled:text-[var(--admin-muted)]"><Plus size={17} />{atLimit ? 'Limit reached' : 'Add table'}</button></div>
    {notice && <p role="status" aria-live="polite" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{notice}</p>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{setup.tables.slice().sort((a, b) => a.number - b.number).map((table) => <article key={table.id} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5">
      <div className="flex items-start justify-between"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--admin-raised)] text-[var(--admin-accent)]"><QrCode size={21} /></span><div><h3 className="font-bold">Table {table.number}</h3><span className={`mt-1 inline-flex items-center gap-1.5 text-xs font-semibold ${table.isActive ? 'text-[var(--admin-emerald-text)]' : 'text-[var(--admin-muted)]'}`}><span className={`h-1.5 w-1.5 rounded-full ${table.isActive ? 'bg-emerald-500' : 'bg-[var(--admin-raised)]'}`} />{table.isActive ? 'Link active' : 'Link paused'}</span></div></div><Wifi size={17} className="text-[var(--admin-muted)]" /></div>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--admin-raised)] px-3 py-2.5"><Link2 size={14} className="shrink-0 text-[var(--admin-accent)]" /><code className="min-w-0 flex-1 truncate text-xs text-[var(--admin-muted)]">{table.accessToken ? `/?table=${table.number}&token=…` : 'Secure link appears after publishing'}</code></div>
      <div className="mt-3 flex gap-2"><button type="button" disabled={!table.isActive} onClick={() => void copyLink(table)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] hover:bg-[var(--admin-raised)] disabled:cursor-not-allowed disabled:opacity-50"><Copy size={14} />Copy link</button><a aria-disabled={!table.isActive || !table.accessToken} href={table.accessToken ? tableUrl(table) : undefined} target="_blank" rel="noreferrer" className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--admin-sidebar)] text-xs font-bold text-white hover:bg-black ${!table.isActive || !table.accessToken ? 'pointer-events-none opacity-50' : ''}`}><ArrowUpRight size={14} />Preview</a></div>
      <button type="button" role="switch" aria-checked={table.isActive} aria-label={`Table ${table.number} link is ${table.isActive ? 'online' : 'offline'}. ${table.isActive ? 'Take offline' : 'Bring online'}`} onClick={() => toggleTable(table.id)} className={`mt-3 flex min-h-11 w-full items-center justify-between rounded-lg px-2 text-sm font-semibold hover:bg-[var(--admin-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]`}><span>{table.isActive ? 'Online' : 'Offline'}</span><span className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${table.isActive ? 'bg-emerald-600' : 'bg-[var(--admin-raised)]'}`}><span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${table.isActive ? 'translate-x-6' : 'translate-x-1'}`} /></span></button>
      <button type="button" onClick={() => removeTable(table)} className="mt-2 min-h-10 w-full rounded-lg text-xs text-[var(--admin-muted)] underline">Remove table {table.number}</button>
    </article>)}
      {!setup.tables.length && <div className="rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] p-8 text-center sm:col-span-2 xl:col-span-3"><h3 className="font-bold">No tables added</h3><p className="mt-1 text-sm text-[var(--admin-muted)]">Add a table to create its customer link.</p></div>}
    </section>
    <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-raised)] p-4 text-sm leading-relaxed text-[var(--admin-muted)]"><strong>For the customer setup:</strong> copy each link into your NFC tag writer or QR code generator, then attach the tag to its table. The same link works in a printed QR code or an NFC tag.</div>
  </div>;
};
