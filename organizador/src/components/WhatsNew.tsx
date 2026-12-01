import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BarChart3, CalendarCheck, CalendarPlus, Clapperboard, Bell, Eye, Hand, Handshake, Receipt, Save, ShieldCheck, Smartphone, Sparkles, Sun, Tag, Zap } from 'lucide-react'
import type { UpdateIcon } from '../lib/changelog'

const ICONS: Record<UpdateIcon, typeof Sun> = { calplus: CalendarPlus, clapper: Clapperboard, calendar: CalendarCheck, handshake: Handshake, receipt: Receipt, chart: BarChart3, tag: Tag, save: Save, sun: Sun, bell: Bell, shield: ShieldCheck, eye: Eye, phone: Smartphone, zap: Zap, hand: Hand }
import { LATEST_UPDATE, unseenUpdates, type Update } from '../lib/changelog'
import { saveProfile, useStore } from '../lib/store'
import { Modal } from './ui'

/** Muestra el popup de novedades una sola vez por actualización (se guarda en la cuenta). */
export function WhatsNew() {
  const profile = useStore((s) => s.profile)
  const otherModal = useStore((s) => s.modal)
  const forced = useStore((s) => s.showUpdates)
  const [open, setOpen] = useState(false)
  const [list, setList] = useState<Update[]>([])

  useEffect(() => {
    if (!profile) return
    if (forced) { setList(unseenUpdates('', '0000')); setOpen(true); return }
    const pending = unseenUpdates(profile.last_seen_update, profile.created_at)
    if (!pending.length) return
    // esperar a que cargue la pantalla y no tapar otra ventana
    const t = setTimeout(() => { if (!useStore.getState().modal) { setList(pending); setOpen(true) } }, 900)
    return () => clearTimeout(t)
  }, [profile?.id, profile?.last_seen_update, forced]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    setOpen(false)
    useStore.setState({ showUpdates: false })
    if (profile && profile.last_seen_update !== LATEST_UPDATE) saveProfile({ last_seen_update: LATEST_UPDATE })
  }

  return (
    <AnimatePresence>
      {open && !otherModal && (
        <Modal key="whatsnew" onClose={close} title={<span className="flex items-center gap-2"><Sparkles size={17} className="text-accent-2" />Novedades en Mi Panel</span>}
          footer={<button className="btn btn-primary w-full sm:w-auto" onClick={close}>¡Entendido!</button>}>
          {list.map((u) => (
            <div key={u.id} className="mb-2">
              <p className="mb-3 text-[13px] text-muted">{u.title} · {new Date(u.id.slice(0, 10) + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'long' })}</p>
              <ul className="space-y-2.5">
                {u.items.map((it, i) => (
                  <motion.li key={it.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.3 }}
                    className="flex gap-3 rounded-xl border border-line bg-surface-2/60 p-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-accent-2" style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)' }}>{(() => { const I = ICONS[it.icon]; return <I size={17} /> })()}</span>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{it.title}</div>
                      <div className="mt-0.5 text-[13px] leading-snug text-muted">{it.text}</div>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>
          ))}
        </Modal>
      )}
    </AnimatePresence>
  )
}
