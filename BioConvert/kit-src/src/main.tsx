/* BioConvert : pont entre la page (JS sans framework) et les composants du kit Liquid Glass UI
   (github.com/bilalgursen/liquid-glass, licence MIT, © 2026 Bilal Abdullah Gürşen), installés tels quels dans
   src/components/liquid-glass. Chaque fonction monte un composant dans un élément de la page et rend un objet
   pour le mettre à jour. Construit par `npm run build` → BioConvert/kit.js + BioConvert/kit.css. */
import './kit.css'
import { createRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import type { ReactNode } from 'react'
import { GlassTabs, GlassButton, GlassActionButton, GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from './components/liquid-glass'
import { GlassSelect } from './components/liquid-glass/glass-select'
import { GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent } from './components/liquid-glass/glass-accordion'
import { GlassToaster, toast } from './components/liquid-glass/glass-toast'
import { GlassDropdownMenu, GlassDropdownMenuTrigger, GlassDropdownMenuContent, GlassDropdownMenuItem } from './components/liquid-glass/glass-dropdown-menu'

const H = ({ html, className = '' }: { html: string; className?: string }) => <span className={`contents ${className}`} dangerouslySetInnerHTML={{ __html: html }} />

function mount<P>(el: HTMLElement, View: (p: P) => ReactNode, props: P) {
  const root: Root = createRoot(el)
  let cur = props
  const draw = () => flushSync(() => root.render(<View {...cur} />))
  draw()
  return { update(p: Partial<P>) { cur = { ...cur, ...p }; draw() }, get props() { return cur }, unmount: () => root.unmount() }
}

/* Voyager : barre d'onglets et choix de la grandeur recherchée */
type TabsP = { options: { value: string; label: string; icon?: string }[]; value: string; onChange: (v: string) => void; label: string; size?: 'sm' | 'md' | 'lg'; nav?: boolean }
const TabsV = ({ options, value, onChange, label, size = 'md', nav }: TabsP) => (
  <GlassTabs aria-label={label} size={size} value={value} onValueChange={onChange}
    className={nav ? 'bc-nav w-full' : 'bc-seg w-full'}
    highlightClassName={nav ? 'bg-[#1c1c1e] dark:bg-[#e5e5ea]' : 'bg-white dark:bg-neutral-700'}
    options={options.map((o) => ({ value: o.value, label: o.label, ...(o.icon ? { icon: <H html={o.icon} /> } : {}) }))} />
)

/* Étirer : la liste des unités sort de son bouton */
type SelP = { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; label: string }
const SelV = ({ options, value, onChange, label }: SelP) => (
  <GlassSelect className="bc-sel w-auto gap-0" label={<span className="sr-only">{label}</span>} value={value} options={options} onValueChange={(v) => v && onChange(v)} />
)

/* Appuyer : bouton de verre (icône seule ou texte) */
type BtnP = { html: string; label: string; onClick: (e: any) => void; size?: 'sm' | 'md' | 'lg' | 'xl'; disabled?: boolean; round?: boolean }
const BtnV = ({ html, label, onClick, size = 'lg', disabled, round }: BtnP) => (
  <GlassButton size={size} aria-label={label} title={label} disabled={disabled} onClick={onClick} className={round ? 'bc-round !px-0' : ''}><H html={html} /></GlassButton>
)

/* Fusionner : Copier → Copie… → Copié ✓ */
/* sweep : la page se penche puis une vague argent la traverse quand l'action réussit */
const SWEEP_COLORS = ['#1c1c1e', '#48484a', '#aeaeb2', '#f2f2f7']
type ActP = { label: string; pending: string; success: string; onAction: () => unknown; disabled?: boolean; icon?: string; tone?: 'accent' | 'clear' | 'danger'; sweep?: boolean; from?: 'top' | 'bottom' | 'left' | 'right' | 'center' }
const ActV = ({ label, pending, success, onAction, disabled, icon, tone = 'accent', sweep, from = 'center' }: ActP) => (
  <GlassActionButton material={tone === 'accent' ? 'tinted' : 'clear'} size="lg" disabled={disabled}
    className={`bc-act bc-${tone} w-full ${tone === 'accent' ? 'bg-[#1c1c1e] text-white dark:bg-[#e5e5ea] dark:text-black' : tone === 'danger' ? 'text-[#e5484d]' : ''}`}
    pendingLabel={pending} successLabel={success} resetAfter={1600} onAction={onAction}
    {...(sweep ? { sweep: { from, colors: SWEEP_COLORS } } : {})}
    {...(icon ? { icon: <H html={icon} /> } : {})}>{label}</GlassActionButton>
)

/* Partager : plusieurs actions dans un seul corps de verre */
type GrpP = { label: string; items: { html: string; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }[] }
const GrpV = ({ label, items }: GrpP) => (
  <GlassButtonGroup aria-label={label} size="lg" material="clear" className="bc-grp w-full">
    {items.map((it, i) => [
      i ? <GlassButtonGroupSeparator key={'s' + i} /> : null,
      <GlassButtonGroupItem key={i} onClick={it.onClick} disabled={it.disabled} className={`flex-1 gap-2 ${it.danger ? 'text-[#e5484d]' : ''}`}><H html={it.html} /><span>{it.label}</span></GlassButtonGroupItem>,
    ])}
  </GlassButtonGroup>
)

/* Déplier : tuiles qui s'écartent pour en laisser une s'ouvrir (questions et réponses) */
type AccP = { items: { value: string; icon: string; title: string; subId?: string; sub?: string; body: string }[] }
const AccV = ({ items }: AccP) => (
  <GlassAccordion variant="tiles" keepMounted className="bc-acc w-full">
    {items.map((it) => (
      <GlassAccordionItem key={it.value} value={it.value}>
        <GlassAccordionTrigger className="bc-acc-t">
          <span className="bc-acc-i"><H html={it.icon} /></span>
          <span className="bc-acc-l"><b>{it.title}</b><small id={it.subId}>{it.sub}</small></span>
        </GlassAccordionTrigger>
        <GlassAccordionContent className="bc-acc-c"><div dangerouslySetInnerHTML={{ __html: it.body }} /></GlassAccordionContent>
      </GlassAccordionItem>
    ))}
  </GlassAccordion>
)

/* Unités : un seul menu du kit pour toute la page ; son bouton se pose sur la capsule touchée,
   la liste sort de lui (cou de verre qui s'amincit puis casse) et tout s'y choisit en une touche */
type UMItem = { t: 'label' | 'item'; v?: string; l: string; on?: boolean; keep?: boolean; c?: string }
type UMP = { open: boolean; shown: boolean; label: string; x: number; y: number; w: number; h: number; items: UMItem[]; side?: 'top' | 'bottom'; onPick: (v: string) => void; onOpen: (o: boolean) => void; onDone: (o: boolean) => void }
const CHK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
const UMV = (p: UMP) => (
  <div className="bc-um" style={{ position: 'fixed', left: p.x, top: p.y, width: p.w, height: p.h, zIndex: 99990, visibility: p.shown ? 'visible' : 'hidden' }}>
    <GlassDropdownMenu tempo="quick" open={p.open} onOpenChange={(o) => p.onOpen(o)} onOpenChangeComplete={p.onDone}>
      <GlassDropdownMenuTrigger className="bc-umt">{p.label}</GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="end" side={p.side || 'bottom'} collisionPadding={10} className="bc-umc">
        {p.items.map((it, i) => it.t === 'label'
          ? <div key={'l' + i} data-glass-item="" className={`bc-uml ${it.c || ''}`}>{it.l}</div>
          : <GlassDropdownMenuItem key={it.v} value={it.v} closeOnSelect={!it.keep} onSelect={() => p.onPick(it.v!)} className={`bc-umi ${it.on ? 'bc-on' : ''} ${it.c || ''}`}>{it.on ? CHK : null}<span>{it.l}</span></GlassDropdownMenuItem>)}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  </div>
)

let toasterOn = false
function toaster() {
  if (toasterOn) return
  toasterOn = true
  const el = document.createElement('div')
  el.className = 'bc-toaster'
  document.body.appendChild(el)
  createRoot(el).render(<GlassToaster side="top" align="center" />)
}

;(window as any).LGKit = {
  tabs: (el: HTMLElement, p: TabsP) => mount(el, TabsV, p),
  select: (el: HTMLElement, p: SelP) => mount(el, SelV, p),
  button: (el: HTMLElement, p: BtnP) => mount(el, BtnV, p),
  action: (el: HTMLElement, p: ActP) => mount(el, ActV, p),
  group: (el: HTMLElement, p: GrpP) => mount(el, GrpV, p),
  accordion: (el: HTMLElement, p: AccP) => mount(el, AccV, p),
  umenu: (el: HTMLElement, p: UMP) => mount(el, UMV, p),
  toast: (title: string, o?: { description?: string; type?: 'success' | 'info' | 'error' }) => {
    toaster()
    const f = o?.type === 'success' ? toast.success : o?.type === 'error' ? toast.error : toast
    setTimeout(() => f(title, o?.description ? { description: o.description } : undefined), 0)
  },
}
