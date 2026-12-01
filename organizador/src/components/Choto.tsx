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
      <circle cx="110" cy="128" r="104" fill="color-mix(in srgb, var(--accent) 16%, transparent)" />
      {/* cola */}
      <motion.path d="M150 196 C176 186 196 160 192 132" fill="none" stroke={C.fur} strokeWidth="13" strokeLinecap="round"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        animate={reduce ? undefined : { rotate: [-14, 16, -14] }} transition={loop(0.45)} />
      {/* cuerpo y pecho blanco con manchitas */}
      <path d="M62 236 C56 186 72 146 110 144 C148 146 164 186 158 236 Z" fill={C.fur} {...rim} />
      <path d="M84 156 C94 148 126 148 136 156 C143 186 140 218 132 236 L88 236 C80 218 77 186 84 156 Z" fill={C.white} />
      <g fill={C.spot}><circle cx="98" cy="176" r="3" /><circle cx="120" cy="170" r="2.4" /><circle cx="126" cy="196" r="2.8" /><circle cx="104" cy="204" r="2.2" /></g>
      {/* patas delanteras */}
      <g fill={C.white} stroke={C.whiteShade} strokeWidth="1.2">
        <rect x="80" y="196" width="22" height="40" rx="10" /><rect x="118" y="196" width="22" height="40" rx="10" />
      </g>
      <g fill={C.spot}><circle cx="88" cy="214" r="2" /><circle cx="131" cy="210" r="2.2" /></g>
      {/* orejas cortadas, en punta */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '80% 100%' }} animate={reduce ? undefined : { rotate: [0, -6, 0] }} transition={loop(2.4)}>
        <path d="M62 70 L52 20 L94 52 Z" fill={C.fur} {...rim} /><path d="M64 60 L58 32 L82 52 Z" fill={C.ear} />
      </motion.g>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '20% 100%' }} animate={reduce ? undefined : { rotate: [0, 6, 0] }} transition={loop(2.4, { delay: 0.3 })}>
        <path d="M158 70 L170 22 L126 52 Z" fill={C.fur} {...rim} /><path d="M156 60 L164 34 L138 52 Z" fill={C.ear} />
      </motion.g>
      {/* cabeza */}
      <path d="M110 38 C152 38 172 66 170 102 C168 136 146 160 110 162 C74 160 52 136 50 102 C48 66 68 38 110 38 Z" fill={C.fur} {...rim} />
      <path d="M78 52 C88 44 100 42 106 44" fill="none" stroke={C.furLight} strokeWidth="4" strokeLinecap="round" />
      {/* franja blanca y hocico */}
      <path d="M106 46 C108 44 112 44 114 46 L119 100 L101 100 Z" fill={C.white} />
      <path d="M70 126 C72 104 88 98 110 98 C132 98 148 104 150 126 C150 150 132 164 110 164 C88 164 70 150 70 126 Z" fill={C.white} />
      <g fill={C.speck}><circle cx="84" cy="132" r="1.7" /><circle cx="90" cy="140" r="1.5" /><circle cx="80" cy="142" r="1.4" /><circle cx="136" cy="132" r="1.7" /><circle cx="130" cy="140" r="1.5" /><circle cx="140" cy="142" r="1.4" /></g>
      {/* ojos (parpadean) */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
        animate={reduce ? undefined : { scaleY: [1, 1, 0.12, 1, 1] }} transition={reduce ? undefined : { duration: 4, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}>
        <ellipse cx="84" cy="86" rx="8.5" ry="9" fill={C.eye} /><circle cx="86.8" cy="82.6" r="2.8" fill="#fff" />
        <ellipse cx="136" cy="86" rx="8.5" ry="9" fill={C.eye} /><circle cx="138.8" cy="82.6" r="2.8" fill="#fff" />
      </motion.g>
      {/* nariz y boca */}
      <path d="M95 112 C95 103 125 103 125 112 C125 121 116 126 110 126 C104 126 95 121 95 112 Z" fill={C.nose} />
      <ellipse cx="103" cy="109" rx="3.4" ry="2" fill="#3a3944" />
      <path d="M110 126 L110 132" stroke={C.nose} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M88 131 C96 141 124 141 132 131" fill="none" stroke={C.nose} strokeWidth="2.8" strokeLinecap="round" />
      {/* lengua afuera */}
      <motion.g animate={reduce ? undefined : { y: [0, 3, 0] }} transition={loop(0.6)}>
        <path d="M99 136 C99 162 121 162 121 136 Z" fill={C.tongue} />
        <path d="M110 139 L110 152" stroke={C.tongueLine} strokeWidth="1.8" strokeLinecap="round" />
      </motion.g>
    </svg>
  )
}

/** Choto durmiendo la siesta: respira despacio y salen las zetas */
export function ChotoSleeping({ size = 200, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <svg viewBox="0 0 260 160" width={size} height={size * (160 / 260)} className={className} role="img" aria-label="Choto durmiendo la siesta">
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
      {/* cabeza apoyada */}
      <path d="M24 122 C18 94 36 70 64 70 C92 70 106 92 102 122 C98 134 82 138 64 138 C46 138 28 134 24 122 Z" fill={C.fur} {...rim} />
      <path d="M32 82 L24 50 L52 72 Z" fill={C.fur} {...rim} /><path d="M34 76 L30 58 L46 72 Z" fill={C.ear} />
      <path d="M84 76 L98 48 L72 68 Z" fill={C.fur} {...rim} />
      <path d="M60 74 L66 74 L69 100 L57 100 Z" fill={C.white} />
      <path d="M36 120 C36 106 48 100 63 100 C78 100 90 106 90 120 C90 130 78 136 63 136 C48 136 36 130 36 120 Z" fill={C.white} />
      <g fill={C.speck}><circle cx="46" cy="124" r="1.4" /><circle cx="80" cy="124" r="1.4" /><circle cx="50" cy="130" r="1.2" /></g>
      <path d="M54 110 C54 104 72 104 72 110 C72 116 67 118 63 118 C59 118 54 116 54 110 Z" fill={C.nose} />
      {/* ojos cerrados */}
      <path d="M42 92 C46 96 52 96 56 92" fill="none" stroke={C.speck} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M70 92 C74 96 80 96 84 92" fill="none" stroke={C.speck} strokeWidth="2.6" strokeLinecap="round" />
      {/* patitas adelante */}
      <g fill={C.white} stroke={C.whiteShade} strokeWidth="1.2"><rect x="58" y="130" width="40" height="12" rx="6" /><rect x="86" y="132" width="34" height="11" rx="5.5" /></g>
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
