// Choto 🐾 — el perro de Aracely, dibujado en 2D plano con el estilo de la app.
// Aparece solo en momentos buenos: día libre (durmiendo la siesta) y al terminar todo lo del día (contento).
import { motion, useReducedMotion } from 'motion/react'

const C = {
  fur: '#22212a', furLight: '#34323e', white: '#f3f1ee', whiteShade: '#dcd7d0', spot: '#22212a',
  speck: '#9b97a3', eye: '#7a4a1f', pupil: '#2a1a10', collar: '#3b3631', buckle: '#b9b3a8', nose: '#151419', tongue: '#ec8fa6', tongueLine: '#cf6c87', ear: '#4b3d47', tick: '#8d8a93',
}
// un borde suave para que el pelaje negro no se pierda en el modo oscuro
const rim = { stroke: 'rgba(255,255,255,.10)', strokeWidth: 1.5 }
// contorno para lo blanco: se nota en modo claro (fondo claro) y casi no se ve en el oscuro
const line = { stroke: 'color-mix(in srgb, var(--text) 26%, transparent)', strokeWidth: 1.6 }

const outline = 'color-mix(in srgb, var(--text) 26%, transparent)'
// separa patas blancas del pecho blanco en ambos temas
const legLine = { stroke: '#b4ada2', strokeWidth: 1.6 }
// pintitas grises del pelaje blanco (como en las fotos)
const ticks = (pts: [number, number, number?][]) => <g fill={C.tick} opacity=".75">{pts.map(([x, y, r = 1.6], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>

/** Choto sentado y contento: mueve la cola, inclina la cabeza, parpadea y jadea con la lengua afuera */
export function ChotoHappy({ size = 160, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion()
  const loop = (d: number, extra = {}) => (reduce ? { duration: 0 } : { duration: d, repeat: Infinity, ease: 'easeInOut' as const, ...extra })
  return (
    <svg viewBox="0 0 220 270" width={size} height={size * (270 / 220)} className={className} role="img" aria-label="Choto, contento">
      <circle cx="110" cy="140" r="104" fill="color-mix(in srgb, var(--accent) 16%, transparent)" />
      <ellipse cx="110" cy="263" rx="80" ry="6" fill="color-mix(in srgb, var(--text) 14%, transparent)" />
      {/* cola: baja, de lado a lado sobre el piso */}
      <motion.path d="M168 254 C186 254 202 248 214 236" fill="none" stroke={C.fur} strokeWidth="12" strokeLinecap="round"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        animate={reduce ? undefined : { rotate: [-10, 12, -10] }} transition={loop(0.42)} />
      {/* cuerpo: negro solo en hombros y costados */}
      <path d="M38 262 C30 204 56 156 110 150 C164 156 190 204 182 262 Z" fill={C.fur} {...rim} />
      {/* cuello y pecho blancos, grandes, con pintitas grises */}
      <path d="M60 156 C78 146 142 146 160 156 C172 194 166 236 156 262 L64 262 C54 236 48 194 60 156 Z" fill={C.white} {...line} />
      {ticks([[78, 182], [86, 194, 1.4], [96, 176], [124, 178, 1.4], [136, 188], [144, 176], [104, 204, 1.4], [116, 196], [132, 210], [90, 214, 1.4], [148, 202, 1.3], [72, 200, 1.3]])}
      {/* patas delanteras blancas: salen de los hombros, con contorno y pintitas */}
      <g fill={C.white} {...legLine}>
        <path d="M70 186 C66 210 68 234 70 252 L98 252 C100 232 100 206 96 182 C88 176 76 178 70 186 Z" />
        <path d="M150 186 C154 210 152 234 150 252 L122 252 C120 232 120 206 124 182 C132 176 144 178 150 186 Z" />
      </g>
      {ticks([[78, 214, 1.3], [86, 232], [80, 244, 1.3], [92, 222, 1.2], [140, 214, 1.3], [134, 232], [142, 244, 1.3], [128, 222, 1.2]])}
      {/* patitas con dedos */}
      <g fill={C.white} {...legLine}>
        <path d="M66 252 C66 245 102 245 102 252 L102 258 C102 264 66 264 66 258 Z" />
        <path d="M118 252 C118 245 154 245 154 252 L154 258 C154 264 118 264 118 258 Z" />
      </g>
      <g stroke={outline} strokeWidth="1.5" strokeLinecap="round">
        <path d="M76 255 L76 261" /><path d="M84 254 L84 262" /><path d="M92 255 L92 261" />
        <path d="M128 255 L128 261" /><path d="M136 254 L136 262" /><path d="M144 255 L144 261" />
      </g>
      {/* cabeza (con el collar): se inclina despacio a un costado y al otro */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 95%' }}
        animate={reduce ? undefined : { rotate: [-5, 5, -5] }} transition={loop(3.2)}>
        {/* collar */}
        <path d="M66 158 C88 172 132 172 154 158 L152 168 C130 182 90 182 68 168 Z" fill={C.collar} />
        <rect x="104" y="168" width="12" height="9" rx="2" fill="none" stroke={C.buckle} strokeWidth="2" />
        {/* orejas cortadas, cortitas y redondeadas */}
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '70% 100%' }} animate={reduce ? undefined : { rotate: [0, -6, 0] }} transition={loop(2.4)}>
          <path d="M48 76 C42 62 44 44 56 38 C66 42 74 54 78 66 Z" fill={C.fur} {...rim} /><path d="M54 66 C51 56 53 48 58 46 C63 50 67 56 69 63 Z" fill={C.ear} />
        </motion.g>
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '30% 100%' }} animate={reduce ? undefined : { rotate: [0, 6, 0] }} transition={loop(2.4, { delay: 0.3 })}>
          <path d="M172 76 C178 62 176 44 164 38 C154 42 146 54 142 66 Z" fill={C.fur} {...rim} /><path d="M166 66 C169 56 167 48 162 46 C157 50 153 56 151 63 Z" fill={C.ear} />
        </motion.g>
        {/* cabeza ancha de pitbull */}
        <path d="M110 50 C158 48 184 62 186 96 C188 122 178 142 160 154 C146 163 128 166 110 166 C92 166 74 163 60 154 C42 142 32 122 34 96 C36 62 62 48 110 50 Z" fill={C.fur} {...rim} />
        <path d="M48 118 C52 132 60 142 70 148" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M172 118 C168 132 160 142 150 148" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M66 78 C72 72 84 70 92 74" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M154 78 C148 72 136 70 128 74" fill="none" stroke={C.furLight} strokeWidth="3.5" strokeLinecap="round" />
        {/* franja blanca finita que se ensancha hacia el hocico */}
        <path d="M108.5 52 C109.5 51 110.5 51 111.5 52 L113 80 C116 90 120 96 124 102 L96 102 C100 96 104 90 107 80 Z" fill={C.white} />
        {/* hocico blanco con canitas */}
        <path d="M62 130 C62 108 84 100 110 100 C136 100 158 108 158 130 C158 154 138 168 110 168 C82 168 62 154 62 130 Z" fill={C.white} {...line} />
        {ticks([[72, 126], [78, 134, 1.4], [70, 140, 1.3], [84, 144, 1.2], [76, 150, 1.2], [148, 126], [142, 134, 1.4], [150, 140, 1.3], [136, 144, 1.2], [144, 150, 1.2], [96, 104, 1.1], [124, 104, 1.1]])}
        {/* ojos color miel (parpadean) */}
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          animate={reduce ? undefined : { scaleY: [1, 1, 0.12, 1, 1] }} transition={reduce ? undefined : { duration: 4, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}>
          <ellipse cx="80" cy="88" rx="8" ry="8.5" fill={C.eye} /><circle cx="80.5" cy="88.5" r="4.6" fill={C.pupil} /><circle cx="83" cy="85" r="2.4" fill="#fff" />
          <ellipse cx="140" cy="88" rx="8" ry="8.5" fill={C.eye} /><circle cx="140.5" cy="88.5" r="4.6" fill={C.pupil} /><circle cx="143" cy="85" r="2.4" fill="#fff" />
        </motion.g>
        {/* nariz grande y sonrisa */}
        <path d="M88 115 C88 103 132 103 132 115 C132 126 120 132 110 132 C100 132 88 126 88 115 Z" fill={C.nose} />
        <ellipse cx="100" cy="110" rx="4.4" ry="2.4" fill="#3a3944" />
        <path d="M110 132 L110 138" stroke={C.nose} strokeWidth="2.6" strokeLinecap="round" />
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

/** Choto durmiendo la siesta: cabeza apoyada sobre las patas, respira y salen las zetas */
export function ChotoSleeping({ size = 200, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion()
  const slow = reduce ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const }
  return (
    <svg viewBox="0 0 260 170" width={size} height={size * (170 / 260)} className={className} role="img" aria-label="Choto durmiendo la siesta">
      <ellipse cx="130" cy="158" rx="118" ry="9" fill="color-mix(in srgb, var(--accent) 18%, transparent)" />
      {/* cola */}
      <motion.path d="M218 150 C238 148 250 134 242 122" fill="none" stroke={C.fur} strokeWidth="10" strokeLinecap="round"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }} animate={reduce ? undefined : { rotate: [0, 8, 0] }} transition={slow} />
      {/* cuerpo acostado (respira): lomo negro, panza y pecho blancos con pintitas */}
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }} animate={reduce ? undefined : { scaleY: [1, 1.04, 1] }} transition={slow}>
        <path d="M74 156 C60 110 100 86 154 86 C208 86 234 110 226 156 Z" fill={C.fur} {...rim} />
        <path d="M152 94 C178 94 198 106 202 122" fill="none" stroke={C.furLight} strokeWidth="5" strokeLinecap="round" />
        <path d="M84 156 C82 128 98 110 124 110 C150 112 168 132 172 156 Z" fill={C.white} {...line} />
        {ticks([[108, 128], [120, 122, 1.4], [134, 132], [146, 142, 1.4], [116, 142], [128, 148, 1.3], [100, 146, 1.3], [158, 150, 1.3]])}
        {/* pata de atrás */}
        <path d="M184 156 C182 140 196 132 212 136 C224 140 226 150 222 156 Z" fill={C.furLight} />
      </motion.g>
      {/* patas delanteras estiradas hacia adelante, blancas con pintitas */}
      <g fill={C.white} {...legLine}>
        <path d="M104 140 C80 138 46 138 30 142 C22 144 22 154 30 156 C50 158 86 158 108 156 Z" />
        <path d="M118 148 C98 148 70 150 58 152 C50 154 50 163 58 164 C76 166 104 165 120 162 Z" />
      </g>
      {ticks([[44, 148, 1.3], [62, 146], [80, 150, 1.3], [92, 145, 1.2], [74, 158, 1.3], [96, 157], [108, 155, 1.2]])}
      <g stroke={outline} strokeWidth="1.4" strokeLinecap="round"><path d="M30 145 L30 154" /><path d="M36 144 L36 155" /><path d="M58 155 L58 163" /><path d="M64 154 L64 164" /></g>
      {/* cabeza apoyada sobre las patas (la boca queda a la vista) */}
      <g transform="translate(0 40) rotate(-4 110 107) scale(0.6)">
        <path d="M48 76 C42 62 44 44 56 38 C66 42 74 54 78 66 Z" fill={C.fur} {...rim} /><path d="M54 66 C51 56 53 48 58 46 C63 50 67 56 69 63 Z" fill={C.ear} />
        <path d="M172 76 C178 62 176 44 164 38 C154 42 146 54 142 66 Z" fill={C.fur} {...rim} /><path d="M166 66 C169 56 167 48 162 46 C157 50 153 56 151 63 Z" fill={C.ear} />
        <path d="M110 50 C158 48 184 62 186 96 C188 122 178 142 160 154 C146 163 128 166 110 166 C92 166 74 163 60 154 C42 142 32 122 34 96 C36 62 62 48 110 50 Z" fill={C.fur} stroke="rgba(255,255,255,.10)" strokeWidth="2.4" />
        <path d="M48 118 C52 132 60 142 70 148" fill="none" stroke={C.furLight} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M172 118 C168 132 160 142 150 148" fill="none" stroke={C.furLight} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M108.5 52 C109.5 51 110.5 51 111.5 52 L113 80 C116 90 120 96 124 102 L96 102 C100 96 104 90 107 80 Z" fill={C.white} />
        <path d="M62 130 C62 108 84 100 110 100 C136 100 158 108 158 130 C158 154 138 168 110 168 C82 168 62 154 62 130 Z" fill={C.white} stroke={outline} strokeWidth="2.6" />
        <g fill={C.tick} opacity=".75">{[[72, 126], [78, 134], [70, 140], [84, 144], [148, 126], [142, 134], [150, 140], [136, 144]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" />)}</g>
        <path d="M70 90 C75 96 85 96 90 90" fill="none" stroke={C.speck} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M130 90 C135 96 145 96 150 90" fill="none" stroke={C.speck} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M88 115 C88 103 132 103 132 115 C132 126 120 132 110 132 C100 132 88 126 88 115 Z" fill={C.nose} />
        <path d="M110 132 L110 138" stroke={C.nose} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M90 142 C100 148 120 148 130 142" fill="none" stroke={C.nose} strokeWidth="3.6" strokeLinecap="round" />
      </g>
      {/* zetas */}
      {[0, 1, 2].map((i) => (
        <motion.text key={i} x={112 + i * 14} y={62 - i * 14} fontSize={18 - i * 4} fontWeight="700" fill="var(--accent-2)" fontFamily="inherit"
          initial={{ opacity: reduce ? 0.8 - i * 0.2 : 0, y: 0 }}
          animate={reduce ? undefined : { opacity: [0, 0.9, 0], y: [6, -8, -18] }}
          transition={reduce ? undefined : { duration: 2.6, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}>z</motion.text>
      ))}
    </svg>
  )
}
