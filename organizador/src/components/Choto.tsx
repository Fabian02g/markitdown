// Choto 🐾 — el perro de Aracely, dibujado en 2D plano con el estilo de la app.
// Aparece solo en momentos buenos: día libre (durmiendo la siesta) y al terminar todo lo del día (contento).
import { motion, useReducedMotion } from 'motion/react'

const C = {
  fur: '#22212a', furLight: '#34323e', white: '#f3f1ee', whiteShade: '#dcd7d0', spot: '#22212a',
  speck: '#9b97a3', eye: '#4a2c17', nose: '#151419', tongue: '#ec8fa6', tongueLine: '#cf6c87', ear: '#4b3d47',
}
// un borde suave para que el pelaje negro no se pierda en el modo oscuro
const rim = { stroke: 'rgba(255,255,255,.10)', strokeWidth: 1.5 }

/** Choto sentado y contento: mueve la cola, parpadea y saca la lengua */
export function ChotoHappy({ size = 160, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion()
  const loop = (d: number, extra = {}) => (reduce ? { duration: 0 } : { duration: d, repeat: Infinity, ease: 'easeInOut' as const, ...extra })
  return (
    <svg viewBox="0 0 220 236" width={size} height={size * (236 / 220)} className={className} role="img" aria-label="Choto, contento">
      <circle cx="110" cy="130" r="106" fill="color-mix(in srgb, var(--accent) 16%, transparent)" />
      {/* cola: sale baja desde atrás y se mueve de lado a lado sobre el piso */}
      <motion.path d="M160 226 C178 226 194 220 206 208" fill="none" stroke={C.fur} strokeWidth="12" strokeLinecap="round"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        animate={reduce ? undefined : { rotate: [-10, 12, -10] }} transition={loop(0.42)} />
      {/* cuerpo: cuello grueso y pecho ancho (pitbull), pecho blanco con manchitas */}
      <path d="M46 236 C40 186 62 150 110 146 C158 150 180 186 174 236 Z" fill={C.fur} {...rim} />
      <path d="M80 158 C92 150 128 150 140 158 C150 188 146 220 138 236 L82 236 C74 220 70 188 80 158 Z" fill={C.white} />
      <g fill={C.spot}><circle cx="96" cy="178" r="3" /><circle cx="122" cy="171" r="2.4" /><circle cx="128" cy="198" r="2.8" /><circle cx="102" cy="206" r="2.2" /><circle cx="114" cy="188" r="1.8" /></g>
      {/* patas delanteras, robustas */}
      <g fill={C.white} stroke={C.whiteShade} strokeWidth="1.2">
        <rect x="76" y="194" width="28" height="42" rx="12" /><rect x="116" y="194" width="28" height="42" rx="12" />
      </g>
      <g fill={C.spot}><circle cx="86" cy="214" r="2.2" /><circle cx="132" cy="210" r="2.4" /></g>
      {/* cabeza: se inclina despacio hacia un costado y hacia el otro */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 90%' }}
        animate={reduce ? undefined : { rotate: [-5, 5, -5] }} transition={loop(3.2)}>
        {/* orejas cortadas: cortas, en punta y bien arriba a los costados */}
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '80% 100%' }} animate={reduce ? undefined : { rotate: [0, -6, 0] }} transition={loop(2.4)}>
          <path d="M54 72 L46 30 L86 54 Z" fill={C.fur} {...rim} /><path d="M57 64 L52 40 L76 55 Z" fill={C.ear} />
        </motion.g>
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '20% 100%' }} animate={reduce ? undefined : { rotate: [0, 6, 0] }} transition={loop(2.4, { delay: 0.3 })}>
          <path d="M166 72 L174 30 L134 54 Z" fill={C.fur} {...rim} /><path d="M163 64 L168 40 L144 55 Z" fill={C.ear} />
        </motion.g>
        {/* cabeza ancha y cuadrada, con cachetes marcados */}
        <path d="M110 50 C158 48 184 62 186 96 C188 122 178 142 160 154 C146 163 128 166 110 166 C92 166 74 163 60 154 C42 142 32 122 34 96 C36 62 62 48 110 50 Z" fill={C.fur} {...rim} />
        <path d="M48 118 C52 132 60 142 70 148" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M172 118 C168 132 160 142 150 148" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        {/* cejas y arruguita de la frente */}
        <path d="M66 78 C72 72 84 70 92 74" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M154 78 C148 72 136 70 128 74" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        {/* franja blanca angosta y hocico ancho, cuadrado */}
        <path d="M107 54 C109 52 111 52 113 54 L118 102 L102 102 Z" fill={C.white} />
        <path d="M62 130 C62 108 84 100 110 100 C136 100 158 108 158 130 C158 154 138 168 110 168 C82 168 62 154 62 130 Z" fill={C.white} />
        <g fill={C.speck}><circle cx="76" cy="134" r="1.7" /><circle cx="83" cy="143" r="1.5" /><circle cx="72" cy="145" r="1.4" /><circle cx="144" cy="134" r="1.7" /><circle cx="137" cy="143" r="1.5" /><circle cx="148" cy="145" r="1.4" /></g>
        {/* ojos chicos y separados (parpadean) */}
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          animate={reduce ? undefined : { scaleY: [1, 1, 0.12, 1, 1] }} transition={reduce ? undefined : { duration: 4, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}>
          <ellipse cx="80" cy="88" rx="7.5" ry="8" fill={C.eye} /><circle cx="82.5" cy="85" r="2.5" fill="#fff" />
          <ellipse cx="140" cy="88" rx="7.5" ry="8" fill={C.eye} /><circle cx="142.5" cy="85" r="2.5" fill="#fff" />
        </motion.g>
        {/* nariz grande y sonrisa ancha */}
        <path d="M90 115 C90 104 130 104 130 115 C130 125 119 131 110 131 C101 131 90 125 90 115 Z" fill={C.nose} />
        <ellipse cx="101" cy="111" rx="4" ry="2.2" fill="#3a3944" />
        <path d="M110 131 L110 137" stroke={C.nose} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M78 136 C88 145 100 147 110 145 C120 147 132 145 142 136" fill="none" stroke={C.nose} strokeWidth="3" strokeLinecap="round" />
        {/* boca abierta que jadea, con la lengua afuera */}
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}
          animate={reduce ? undefined : { scaleY: [1, 1.22, 1] }} transition={loop(0.6)}>
          <path d="M86 140 C94 162 126 162 134 140 C124 147 96 147 86 140 Z" fill="#3b1d27" />
          <path d="M97 143 C97 170 123 170 123 143 Z" fill={C.tongue} />
          <path d="M110 146 L110 160" stroke={C.tongueLine} strokeWidth="1.8" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </svg>
  )
}

/** Choto durmiendo la siesta: respira despacio y salen las zetas */
export function ChotoSleeping({ size = 200, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <svg viewBox="0 0 260 162" width={size} height={size * (162 / 260)} className={className} role="img" aria-label="Choto durmiendo la siesta">
      <ellipse cx="128" cy="140" rx="112" ry="9" fill="color-mix(in srgb, var(--accent) 18%, transparent)" />
      {/* cola */}
      <motion.path d="M214 128 C236 126 248 110 240 98" fill="none" stroke={C.fur} strokeWidth="10" strokeLinecap="round"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        animate={reduce ? undefined : { rotate: [0, 8, 0] }} transition={reduce ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} />
      {/* cuerpo (respira) */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
        animate={reduce ? undefined : { scaleY: [1, 1.04, 1] }} transition={reduce ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
        <path d="M74 138 C60 100 98 76 152 76 C204 76 230 100 222 138 Z" fill={C.fur} {...rim} />
        <path d="M150 84 C176 84 196 96 200 112" fill="none" stroke={C.furLight} strokeWidth="5" strokeLinecap="round" />
        <path d="M96 138 C96 114 110 100 130 102 C144 104 150 120 148 138 Z" fill={C.white} />
        <g fill={C.spot}><circle cx="118" cy="120" r="2.6" /><circle cx="132" cy="130" r="2.2" /></g>
        <ellipse cx="198" cy="132" rx="20" ry="9" fill={C.furLight} />
      </motion.g>
      {/* cabeza apoyada: la misma cabeza de pitbull de Choto contento, más chica, con ojos y boca cerrados */}
      <g transform="translate(-2 42) rotate(-4 110 107) scale(0.62)">
        <path d="M54 72 L46 30 L86 54 Z" fill={C.fur} {...rim} /><path d="M57 64 L52 40 L76 55 Z" fill={C.ear} />
        <path d="M166 72 L174 30 L134 54 Z" fill={C.fur} {...rim} /><path d="M163 64 L168 40 L144 55 Z" fill={C.ear} />
        <path d="M110 50 C158 48 184 62 186 96 C188 122 178 142 160 154 C146 163 128 166 110 166 C92 166 74 163 60 154 C42 142 32 122 34 96 C36 62 62 48 110 50 Z" fill={C.fur} stroke="rgba(255,255,255,.10)" strokeWidth="2.4" />
        <path d="M48 118 C52 132 60 142 70 148" fill="none" stroke={C.furLight} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M172 118 C168 132 160 142 150 148" fill="none" stroke={C.furLight} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M107 54 C109 52 111 52 113 54 L118 102 L102 102 Z" fill={C.white} />
        <path d="M62 130 C62 108 84 100 110 100 C136 100 158 108 158 130 C158 154 138 168 110 168 C82 168 62 154 62 130 Z" fill={C.white} />
        <g fill={C.speck}><circle cx="76" cy="134" r="2.4" /><circle cx="83" cy="143" r="2.1" /><circle cx="72" cy="145" r="2" /><circle cx="144" cy="134" r="2.4" /><circle cx="137" cy="143" r="2.1" /><circle cx="148" cy="145" r="2" /></g>
        <path d="M70 90 C75 96 85 96 90 90" fill="none" stroke={C.speck} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M130 90 C135 96 145 96 150 90" fill="none" stroke={C.speck} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M90 115 C90 104 130 104 130 115 C130 125 119 131 110 131 C101 131 90 125 90 115 Z" fill={C.nose} />
        <path d="M110 131 L110 137" stroke={C.nose} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M90 140 C100 146 120 146 130 140" fill="none" stroke={C.nose} strokeWidth="3.6" strokeLinecap="round" />
      </g>
      {/* patitas adelante */}
      <g fill={C.white} stroke={C.whiteShade} strokeWidth="1.2"><rect x="60" y="134" width="44" height="13" rx="6.5" /><rect x="92" y="136" width="38" height="12" rx="6" /></g>
      {/* zetas */}
      {[0, 1, 2].map((i) => (
        <motion.text key={i} x={108 + i * 14} y={56 - i * 14} fontSize={18 - i * 4} fontWeight="700" fill="var(--accent-2)" fontFamily="inherit"
          initial={{ opacity: reduce ? 0.8 - i * 0.2 : 0, y: 0 }}
          animate={reduce ? undefined : { opacity: [0, 0.9, 0], y: [6, -8, -18] }}
          transition={reduce ? undefined : { duration: 2.6, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}>z</motion.text>
      ))}
    </svg>
  )
}
