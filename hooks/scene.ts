import type { Phase } from '../types'

// Midnight Circuit: a grandstand view of a fictional floodlit street circuit.
// Drawn once in a 1600x1000 box, cropped to fit (xMidYMid slice); media rules
// pull the edge structures inward on narrow screens and drop peripheral detail.

const SKY = '#080F20'
const BLUE = '#456A91'
const AMBER = '#E8BB78'
const STONE = '#343844'
const ASPHALT = '#15151E'
const RED = '#E10600'

// Deterministic randomness, so the skyline is the same on every draw.
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

const HORIZON = 600

// Far skyline: one path of blocks with a few tapered towers and spires.
const far = (() => {
  let d = ''
  for (let x = -20; x < 1620; ) {
    const w = 30 + rand() * 50
    const h = 60 + rand() * 150
    const top = HORIZON - h
    if (rand() < 0.15) {
      d += `M${x.toFixed(0)} ${HORIZON}V${top.toFixed(0)}L${(x + w / 2).toFixed(0)} ${(top - 40).toFixed(0)}L${(x + w).toFixed(0)} ${top.toFixed(0)}V${HORIZON}Z`
    } else {
      d += `M${x.toFixed(0)} ${HORIZON}V${top.toFixed(0)}H${(x + w).toFixed(0)}V${HORIZON}Z`
    }
    x += w + rand() * 6
  }
  return d
})()

// Near skyline: fewer, taller, distinctive buildings, each with lit windows
// spread across three groups that dim and relight on their own slow cycles.
const near = (() => {
  let body = ''
  const windows = ['', '', '']
  const towers: Array<[number, number, number, 'flat' | 'slant' | 'spire']> = [
    [250, 70, 300, 'slant'], [340, 50, 220, 'flat'], [520, 60, 250, 'spire'],
    [610, 45, 180, 'flat'], [930, 80, 330, 'spire'], [1030, 55, 210, 'flat'],
    [1180, 65, 270, 'slant'], [1270, 50, 200, 'flat'], [1400, 70, 240, 'flat'],
  ]
  for (const [x, w, h, kind] of towers) {
    const top = HORIZON - h
    if (kind === 'slant') {
      body += `M${x} ${HORIZON}V${top + 30}L${x + w} ${top}V${HORIZON}Z`
    } else if (kind === 'spire') {
      body += `M${x} ${HORIZON}V${top}H${x + w}V${HORIZON}ZM${x + w / 2 - 2} ${top}V${top - 70}h4V${top}Z`
    } else {
      body += `M${x} ${HORIZON}V${top}H${x + w}V${HORIZON}Z`
    }
    for (let y = top + 40; y < HORIZON - 12; y += 11) {
      for (let wx = x + 6; wx < x + w - 6; wx += 8) {
        const r = rand()
        if (r < 0.22) {
          windows[Math.floor(rand() * 3)] += `M${wx} ${y}h3v5h-3Z`
        }
      }
    }
  }
  return { body, windows }
})()

// Track geometry, in perspective: the far edge is thin, the near edge wide.
const FAR_EDGE = 'M-100 830C300 690 700 640 1000 660C1300 680 1500 720 1700 630'
const NEAR_EDGE = 'M-100 1000C300 830 700 780 1000 800C1300 820 1500 860 1700 760'
const TRACK = `${FAR_EDGE}L1700 760C1500 860 1300 820 1000 800C700 780 300 830 -100 1000Z`
// The racing line, from the circuit entrance (right) toward the grandstand.
export const LINE = 'M1700 695C1500 790 1300 750 1000 730C700 710 300 760 -100 915'

const tower = (x: number, flip: boolean) => {
  const s = flip ? -1 : 1
  return `<g class="tower">
<path d="M${x - 4} 760V250h8V760Z" fill="${STONE}"/>
<path d="M${x - 3} 300l${-14 * s} 40M${x - 3} 380l${-14 * s} 40M${x - 3} 460l${-14 * s} 40" stroke="${STONE}" stroke-width="2"/>
<rect x="${x - 34}" y="232" width="68" height="22" rx="3" fill="#22252F"/>
<path d="M${x - 30} 238h60v10h-60Z" fill="${AMBER}" opacity="0.9"/>
<g class="beam"><path class="cone" d="M${x - 30} 248L${x - 30 + 280 * s - 160} 860L${x + 30 + 280 * s + 120} 860L${x + 30} 248Z" fill="url(#cone)"/></g>
</g>`
}

const grandstand = `<g class="detail stand">
<path d="M80 640L420 600V690H80Z" fill="#1D2130"/>
<path d="M60 600L440 560L450 572L70 612Z" fill="${STONE}"/>
<path d="M90 650L415 612M95 662L415 626M100 674L415 640" stroke="#2A2F3E" stroke-width="3"/>
<path d="M120 620v70M200 612v78M280 604v86M360 596v94" stroke="${STONE}" stroke-width="3"/>
</g>`

const pit = (() => {
  let doors = ''
  for (let i = 0; i < 6; i++) {
    doors += `<rect x="${1190 + i * 58}" y="640" width="40" height="26" fill="${AMBER}" opacity="${(0.55 + (i % 3) * 0.12).toFixed(2)}"/>`
  }
  return `<g class="detail pit">
<rect x="1170" y="600" width="370" height="70" fill="#1D2130"/>
<rect x="1160" y="592" width="390" height="10" fill="${STONE}"/>
<rect x="1170" y="612" width="370" height="2" fill="${AMBER}" opacity="0.35"/>
${doors}
</g>`
})()

// Small trackside lights along the far barrier.
const tracksideLights = (() => {
  let d = ''
  for (let i = 0; i < 26; i++) {
    const t = i / 25
    const x = -60 + t * 1720
    const y = 818 - Math.sin(t * Math.PI) * 170 - t * 120 + Math.sin(t * Math.PI * 2.2) * 18
    d += `M${x.toFixed(0)} ${y.toFixed(0)}h2v2h-2Z`
  }
  return `<path class="detail" d="${d}" fill="${AMBER}" opacity="0.7"/>`
})()

const STATIC = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${SKY}"/><stop offset="0.5" stop-color="#0C1630"/><stop offset="0.62" stop-color="#16243F"/><stop offset="1" stop-color="${ASPHALT}"/>
</linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="${BLUE}" stop-opacity="0.45"/><stop offset="1" stop-color="${BLUE}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${AMBER}" stop-opacity="0.30"/><stop offset="0.7" stop-color="${AMBER}" stop-opacity="0.06"/><stop offset="1" stop-color="${AMBER}" stop-opacity="0"/>
</linearGradient>
<radialGradient id="haze" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="${BLUE}" stop-opacity="0.16"/><stop offset="1" stop-color="${BLUE}" stop-opacity="0"/>
</radialGradient>
<radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="${AMBER}" stop-opacity="0.16"/><stop offset="1" stop-color="${AMBER}" stop-opacity="0"/>
</radialGradient>
<radialGradient id="beam" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#FFF6E2"/><stop offset="0.35" stop-color="${AMBER}" stop-opacity="0.5"/><stop offset="1" stop-color="${AMBER}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="trail" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="${RED}" stop-opacity="0"/><stop offset="0.7" stop-color="${RED}" stop-opacity="0.55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.85"/>
</linearGradient>
<linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#1E1F2A"/><stop offset="1" stop-color="${ASPHALT}"/>
</linearGradient>
</defs>
<rect x="-400" y="0" width="2400" height="1000" fill="url(#sky)"/>
<ellipse cx="800" cy="590" rx="950" ry="200" fill="url(#glow)"/>
<path d="${far}" fill="#141B2E"/>
<path d="${near.body}" fill="#1B2133"/>
<path class="w w0" d="${near.windows[0]}" fill="${AMBER}" opacity="0.55"/>
<path class="w w1" d="${near.windows[1]}" fill="${AMBER}" opacity="0.45"/>
<path class="w w2" d="${near.windows[2]}" fill="#C9D6E8" opacity="0.35"/>
<ellipse class="haze h0" cx="500" cy="610" rx="700" ry="90" fill="url(#haze)"/>
<ellipse class="haze h1" cx="1200" cy="660" rx="600" ry="70" fill="url(#haze)"/>
<rect x="-400" y="600" width="2400" height="400" fill="${ASPHALT}" opacity="0.55"/>
${grandstand}
${pit}
<g class="left">${tower(140, false)}</g>
<g class="right">${tower(1460, true)}</g>
<path d="${TRACK}" fill="url(#road)"/>
<path d="${FAR_EDGE}" fill="none" stroke="${STONE}" stroke-width="10" transform="translate(0 -9)"/>
${tracksideLights}
<path d="M-100 880C300 735 700 690 1000 708C1300 726 1500 770 1700 680" fill="none" stroke="#0F1017" stroke-width="2" stroke-dasharray="90 40 30 120" opacity="0.6"/>
<path d="M-100 950C300 790 700 742 1000 760C1300 778 1500 820 1700 722" fill="none" stroke="#0F1017" stroke-width="3" stroke-dasharray="140 60 40 90" opacity="0.5"/>
<ellipse class="refl r0" cx="320" cy="790" rx="190" ry="26" fill="url(#pool)"/>
<ellipse class="refl r1" cx="1260" cy="770" rx="170" ry="22" fill="url(#pool)"/>
<path d="${FAR_EDGE}" fill="none" stroke="#F5F5F7" stroke-opacity="0.55" stroke-width="5"/>
<path d="${FAR_EDGE}" fill="none" stroke="${RED}" stroke-opacity="0.8" stroke-width="5" stroke-dasharray="14 14"/>
<path d="${NEAR_EDGE}" fill="none" stroke="#F5F5F7" stroke-opacity="0.55" stroke-width="11"/>
<path d="${NEAR_EDGE}" fill="none" stroke="${RED}" stroke-opacity="0.8" stroke-width="11" stroke-dasharray="30 30"/>
<path d="${NEAR_EDGE}" fill="none" stroke="${STONE}" stroke-width="16" transform="translate(0 16)"/>`

// Every ambient loop has its own period, none sharing a factor, so the whole
// never visibly repeats. A redraw resumes each loop where the clock says it is.
const LOOPS: Array<[string, string, number]> = [
  ['w0', 'win', 37], ['w1', 'win', 53], ['w2', 'win', 43],
  ['h0', 'drift', 71], ['h1', 'drift', 89],
  ['left .cone', 'flood', 11], ['right .cone', 'flood', 13],
  ['r0', 'shimmer', 7], ['r1', 'shimmer', 9],
]

const CSS = `
.w{animation:win 37s ease-in-out infinite}
@keyframes win{0%,38%{opacity:0.55}46%,64%{opacity:0.15}72%,100%{opacity:0.55}}
@keyframes drift{0%{transform:translateX(-80px)}50%{transform:translateX(90px)}100%{transform:translateX(-80px)}}
@keyframes flood{0%,100%{opacity:1}40%{opacity:0.86}70%{opacity:0.95}}
@keyframes shimmer{0%,100%{opacity:0.9;transform:translateX(0)}50%{opacity:0.6;transform:translateX(12px)}}
.haze{animation:drift 71s ease-in-out infinite}
.cone{animation:flood 11s ease-in-out infinite}
.refl{animation:shimmer 7s ease-in-out infinite}
.car{offset-path:path('${LINE}');offset-rotate:auto;offset-distance:0%;opacity:0;animation:run 9s cubic-bezier(0.45,0.05,0.55,0.95) infinite}
@keyframes run{0%{offset-distance:0%;transform:scale(0.65);opacity:0}8%{opacity:1}45%{transform:scale(1)}92%{opacity:1}100%{offset-distance:100%;transform:scale(1.5);opacity:0}}
.lamps{opacity:0.9;animation:emerge 4s ease-out 1}
@keyframes emerge{from{opacity:0}to{opacity:0.9}}
.lit{opacity:1;animation:warm 1.6s ease-out 1}
@keyframes warm{from{opacity:0}to{opacity:1}}
.fade{opacity:0;animation:settle 3s ease-out 1}
@keyframes settle{from{opacity:0.7}to{opacity:0}}
@media (max-aspect-ratio: 13/10){.left{transform:translateX(230px)}.right{transform:translateX(-230px)}}
@media (max-aspect-ratio: 1/1){.left{transform:translateX(470px)}.right{transform:translateX(-470px)}.detail{display:none}.beam{opacity:0.4}}
`

const CAR = `<g class="car"><rect x="-70" y="-2" width="66" height="4" rx="2" fill="url(#trail)"/>
<rect x="-6" y="-3" width="14" height="6" rx="2.5" fill="${RED}"/><rect x="-3" y="-1" width="7" height="2" fill="#F5F5F7"/></g>`

// Headlights at the circuit entrance, far right where the track meets the pit.
const LAMPS = `<g class="lamps"><circle cx="1584" cy="664" r="14" fill="url(#beam)"/><circle cx="1606" cy="660" r="14" fill="url(#beam)"/></g>`

// Typing: a barely-there lift of the track lighting.
const LIFT = `<path class="lit" d="${TRACK}" fill="${AMBER}" opacity="1" fill-opacity="0.035"/>`

// Done: the car's light trail lingers on the line, then fades.
const FADE = `<path class="fade" d="${LINE}" fill="none" stroke="${RED}" stroke-width="3" stroke-opacity="0.6"/>`

export const scene = (phase: Phase, nowMs: number) => {
  const t = nowMs / 1000
  const delays = LOOPS.map(([cls, , period]) => `.${cls}{animation-duration:${period}s;animation-delay:-${(t % period).toFixed(2)}s}`).join('')
  const live =
    phase === 'processing' ? LAMPS
    : phase === 'streaming' ? CAR
    : phase === 'typing' ? LIFT
    : phase === 'done' ? FADE
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${CSS}${delays}</style>${STATIC}${live}</svg>`
}
