import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronRight, MessageSquare, Moon, Palette, Sun, Wifi } from 'lucide-react';
import type { RestaurantSetup } from '../../../data/restaurantSetup';
import { normalizeRestaurantTheme, restaurantThemeStyle, THEME_PRESETS } from '../../../config/restaurantTheme';

export function ThemePage({ setup, onChange }: { setup: RestaurantSetup; onChange: (setup: RestaurantSetup) => void }) {
  const theme = normalizeRestaurantTheme(setup.restaurant.theme);
  const [hex, setHex] = useState(theme.accent);
  const [previewMode, setPreviewMode] = useState<'dark' | 'light'>('dark');
  useEffect(() => setHex(theme.accent), [theme.accent]);
  const valid = /^#[\da-f]{6}$/i.test(hex);
  const setAccent = (accent: string) => onChange({ ...setup, restaurant: { ...setup.restaurant, theme: { accent: accent.toUpperCase() } } });
  const selected = THEME_PRESETS.find((preset) => preset.accent === theme.accent);
  const dark = previewMode === 'dark';
  const dish = setup.menuItems.find((item) => item.isAvailable);
  const name = setup.restaurant.name || 'Your restaurant';

  return <div className="space-y-6">
    <div className="max-w-2xl"><h2 className="text-xl font-bold">Your restaurant, your colors</h2><p className="mt-2 text-sm leading-relaxed text-[var(--admin-muted)]">Choose a color for your workspace and guest page. Preview it here, then publish when you’re ready.</p></div>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <fieldset className="p-5 sm:p-6">
          <legend className="sr-only">Restaurant color palette</legend>
          <h3 className="font-bold">Choose a palette</h3><p className="mt-1 text-sm text-[var(--admin-muted)]">Start with a color that fits your space.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {THEME_PRESETS.map((preset) => <button key={preset.name} type="button" aria-pressed={theme.accent === preset.accent} onClick={() => setAccent(preset.accent)} className={`relative rounded-xl border p-3 text-left transition-colors ${theme.accent === preset.accent ? 'border-[var(--admin-accent)] ring-1 ring-[var(--admin-accent)]' : 'border-[var(--admin-border)] hover:bg-[var(--admin-raised)]'}`}>
              <span aria-hidden="true" className="mb-3 flex h-14 overflow-hidden rounded-lg" style={restaurantThemeStyle(preset)}><span className="w-1/2 bg-[var(--brand-primary)]" /><span className="w-1/4 bg-[var(--brand-bg)]" /><span className="w-1/4 bg-[var(--brand-accent)]" /></span>
              <span className="flex items-center justify-between gap-2 text-sm font-semibold">{preset.name}{theme.accent === preset.accent && <Check size={16} className="text-[var(--admin-accent)]" />}</span>
            </button>)}
          </div>
        </fieldset>
        <div className="border-t border-[var(--admin-border)] p-5 sm:p-6">
          <h3 className="font-bold">Use your own color</h3><p id="brand-color-help" className="mt-1 text-sm text-[var(--admin-muted)]">Pick a color or enter its hex code. Text and buttons adjust to stay readable.</p>
          <div className="mt-4 flex items-center gap-3">
            <label className="relative block h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[var(--admin-border)]" style={{ backgroundColor: theme.accent }}><span className="sr-only">Pick brand color</span><input type="color" value={theme.accent} onChange={(event) => setAccent(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" /></label>
            <div className="max-w-52 flex-1"><label htmlFor="brand-color-hex" className="sr-only">Brand color hex code</label><input id="brand-color-hex" value={hex} spellCheck={false} autoComplete="off" maxLength={7} aria-invalid={!valid} aria-describedby={valid ? 'brand-color-help' : 'brand-color-error'} onChange={(event) => { const value = event.target.value; setHex(value); if (/^#[\da-f]{6}$/i.test(value)) setAccent(value); }} className="min-h-12 w-full rounded-xl border border-[var(--admin-border)] px-3 font-mono text-sm uppercase" /></div>
            <span className="text-sm text-[var(--admin-muted)]">{selected?.name ?? 'Custom'}</span>
          </div>
          {!valid && <p id="brand-color-error" role="alert" className="mt-2 text-sm text-[var(--admin-red-text)]">Enter a full hex color, like #25634C.</p>}
        </div>
        <div className="flex items-start gap-3 border-t border-[var(--admin-border)] bg-[var(--admin-raised)] p-5 text-sm sm:px-6"><Palette size={18} className="mt-0.5 shrink-0 text-[var(--admin-accent)]" /><p className="leading-relaxed text-[var(--admin-muted)]">This theme belongs to <strong className="font-semibold text-[var(--admin-text)]">{name}</strong>. Save a draft to keep working, or publish to update the guest page.</p></div>
      </div>

      <section aria-label="Guest theme preview" className="mx-auto w-full max-w-[380px] xl:max-w-none">
        <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-bold">Guest page preview</h3><div className="flex rounded-lg border border-[var(--admin-border)] p-1" aria-label="Preview appearance">
          {(['dark', 'light'] as const).map((mode) => <button key={mode} type="button" aria-label={`Preview ${mode} mode`} aria-pressed={previewMode === mode} onClick={() => setPreviewMode(mode)} className={`flex h-8 w-9 items-center justify-center rounded-md ${previewMode === mode ? 'bg-[var(--admin-raised)] text-[var(--admin-accent)]' : 'text-[var(--admin-muted)]'}`}>{mode === 'dark' ? <Moon size={15} /> : <Sun size={15} />}</button>)}
        </div></div>
        <div style={restaurantThemeStyle(theme)} className={`overflow-hidden rounded-[24px] border border-[var(--admin-border)] shadow-sm ${dark ? 'bg-[var(--brand-bg)] text-[var(--brand-text)]' : 'bg-[#F2F2F7] text-[#1C1C1E]'}`}>
          <div className="relative h-32 overflow-hidden bg-gradient-to-br from-[var(--brand-strong)] to-[var(--brand-bg)]">
            {setup.restaurant.coverImageUrl && <img src={setup.restaurant.coverImageUrl} alt="" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} />}
            <div className="absolute inset-0 bg-black/25" />
          </div>
          <div className="relative -mt-7 px-5 pb-5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[var(--brand-bg)] bg-[var(--brand-primary)] text-lg font-bold text-white">{name.trim().slice(0, 2).toUpperCase()}</span>
            <h4 className="mt-3 text-xl font-bold">{name}</h4><p className={`mt-1 text-xs ${dark ? 'text-[var(--brand-accent)]' : 'text-[var(--brand-accent-light)]'}`}>{setup.restaurant.tagline || 'Welcome to our table'}</p>
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-[var(--brand-primary)] p-4 text-white"><BookOpen size={21} /><span className="flex-1 text-sm font-bold">View menu</span><ChevronRight size={16} /></div>
            <div className="mt-3 grid grid-cols-2 gap-3">{[{ icon: Wifi, label: 'Guest Wi-Fi' }, { icon: MessageSquare, label: 'Feedback' }].map(({ icon: Icon, label }) => <div key={label} className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${dark ? 'border-[var(--brand-border)] bg-[var(--brand-raised)]' : 'border-gray-200 bg-white'}`}><Icon size={16} className={dark ? 'text-[var(--brand-accent)]' : 'text-[var(--brand-accent-light)]'} />{label}</div>)}</div>
            {dish && <div className={`mt-5 border-t pt-4 ${dark ? 'border-[var(--brand-border)]' : 'border-gray-200'}`}><p className="mb-3 text-xs font-bold">From the menu</p><div className="flex justify-between gap-4 text-sm"><span>{dish.name}</span><span className={dark ? 'text-[var(--brand-accent)]' : 'text-[var(--brand-accent-light)]'}>₹{dish.price}</span></div></div>}
          </div>
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-[var(--admin-muted)]">Color preview · Your services and menu stay as configured.</p>
      </section>
    </div>
  </div>;
}
