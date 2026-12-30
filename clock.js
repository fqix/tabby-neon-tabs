// While it's the clock's turn, draws a seven-segment clock over the active tab's title; style.js hides the title, places and colors the clock.
const { showAnimation } = require('./rotation')

const SCRAMBLE_MS = 1600
const SCRAMBLE_STEP_MS = 60
/** On the full minute a comet flies from left to right, and each digit settles as it passes. */
const SWEEP_MS = 1800
const SWEEP_FROM = -30
const SWEEP_TO = 150
/** The comet's tail and particles: distance behind the head, vertical offset, radius, opacity. They fade mostly by shrinking: low opacity looks gray. */
const TAIL = [
    ...Array.from({ length: 22 }, (_, i) => [i * 1.5, 0, 2.4 * (1 - i / 22) ** 1.3 + 0.1, 0.95 - 0.2 * i / 22]),
    ...Array.from({ length: 16 }, (_, i) => [4 + i * 2.6, Math.sin(i * 2.4) * (2.5 + i * 0.35), 1.4 * (1 - i / 19), 0.95 - 0.2 * i / 16]),
]
/** Lit segments of each digit, in the order top, top right, bottom right, bottom, bottom left, top left, middle. */
const LIT = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011']
/** The seven segments of an "8", 10 wide and 18 high. */
const SEGMENTS = [
    'M1.4 1L2.4 0H7.6L8.6 1L7.6 2H2.4Z', 'M9 1.4L10 2.4V7.6L9 8.6L8 7.6V2.4Z', 'M9 9.4L10 10.4V15.6L9 16.6L8 15.6V10.4Z',
    'M1.4 17L2.4 16H7.6L8.6 17L7.6 18H2.4Z', 'M1 9.4L2 10.4V15.6L1 16.6L0 15.6V10.4Z', 'M1 1.4L2 2.4V7.6L1 8.6L0 7.6V2.4Z',
    'M1.4 9L2.4 8H7.6L8.6 9L7.6 10H2.4Z',
]
const COLON = ['M0 5h2v2H0Z', 'M0 11h2v2H0Z']

const NS = 'http://www.w3.org/2000/svg'
const add = (parent, tag, attributes) => {
    const el = parent.appendChild(document.createElementNS(NS, tag))
    for (const [name, value] of Object.entries(attributes)) { el.setAttribute(name, value) }
    return el
}

/** All segments of hh:mm:ss, plus the comet. `cells` holds each character's segments and right edge; the comet's head is on its own layer, above the color band, to stay white. */
function createDisplay () {
    const [svg, headLayer] = [0, 1].map(() => {
        const el = document.createElementNS(NS, 'svg')
        el.setAttribute('viewBox', '0 0 94 18')
        return el
    })
    let x = 0
    const cells = [...'00:00:00'].map(char => {
        const g = add(svg, 'g', { transform: `translate(${x} 0)` })
        x += char === ':' ? 6 : 14.4
        return { paths: (char === ':' ? COLON : SEGMENTS).map(d => add(g, 'path', { d })), right: x - 3 }
    })
    const comet = [add(svg, 'g', {}), add(headLayer, 'g', {})]
    TAIL.forEach(([dx, dy, r, opacity]) => add(comet[0], 'circle', { cx: -dx, cy: dy, r, opacity }))
    add(comet[1], 'circle', { r: 4.2, opacity: 0.25 })
    add(comet[1], 'circle', { r: 2.3 })
    return { layers: [svg, headLayer], cells, comet }
}

function isClockTurn (tab) {
    const show = showAnimation(tab)
    return !!show && show.effect.getComputedTiming().progress >= clockFrom
}

/** The active tab's title element, or null when it isn't the clock's turn. */
function clockTitle () {
    const tab = document.querySelector('tab-header.active')
    return tab && isClockTurn(tab) ? tab.querySelector('.name') : null
}

/** Progress of the rotation at which the clock's turn starts; never while the clock is off. */
let clockFrom = Infinity
const display = createDisplay()
let shown = null
let scrambleFrom = -Infinity
let sweeping = false
let noiseAt = 0

/** Draw `text`; `settled` tells whether a character has settled. The segments of the others flicker at random. */
function draw (text, settled) {
    const now = performance.now()
    const noise = now - noiseAt >= SCRAMBLE_STEP_MS - 5
    if (noise) { noiseAt = now }
    display.cells.forEach(({ paths, right }, i) => {
        const done = settled(i, right)
        if (!done && !noise) { return }
        const lit = text[i] === ':' ? '11' : LIT[text[i]]
        paths.forEach((path, k) => path.setAttribute('opacity', (done ? lit[k] === '1' : Math.random() < 0.5) ? 1 : 0.1))
    })
}

function tick () {
    const title = clockTitle()
    const entered = title !== shown
    if (entered) {
        shown?.removeAttribute('data-clock')
        title?.setAttribute('data-clock', '')
        shown = title
    }
    if (!title) {
        display.layers.forEach(layer => layer.remove())
    } else if (display.layers.some(layer => layer.parentNode !== title)) {
        title.append(...display.layers)
    }
    const now = performance.now()
    const text = new Date().toTimeString().slice(0, 8)
    // The comet settles the digits on the full minute; every other 10 seconds, and when the clock's turn starts, they scramble
    if (entered || text.endsWith('0') && now - scrambleFrom > SWEEP_MS + 1000) {
        scrambleFrom = now
        sweeping = !entered && text.endsWith('00')
    }
    const progress = (now - scrambleFrom) / (sweeping ? SWEEP_MS : SCRAMBLE_MS)
    const active = title && progress < 1
    const head = SWEEP_FROM + (SWEEP_TO - SWEEP_FROM) * progress
    display.comet.forEach(g => {
        g.setAttribute('visibility', sweeping && active ? 'visible' : 'hidden')
        g.setAttribute('transform', `translate(${head.toFixed(2)} ${(9 + 2.5 * Math.sin(progress * 6.3)).toFixed(2)})`)
    })
    if (title) {
        draw(text, (i, right) => sweeping ? head >= right : progress >= 0.35 + 0.65 * (i + 1) / text.length)
    }
    if (sweeping && active) {
        requestAnimationFrame(tick)
    } else {
        setTimeout(tick, active ? SCRAMBLE_STEP_MS : 1000 - Date.now() % 1000)
    }
}

/** The clock comes last, so it takes the last share of the rotation. */
const setClock = names => { clockFrom = names.includes('clock') ? 1 - 1 / names.length : Infinity }

module.exports = { startClock: tick, setClock, isClockTurn }
