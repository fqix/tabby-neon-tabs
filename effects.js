// Each effect is a 75-frame film strip: one SVG with the frames stacked from top to bottom, which the style plays by shifting it frame by frame.
// It is a dark mask over the color band: cut-outs show the current color, so changing color needs no redraw. Only highlights are painted, in white.
const BACKGROUND = '#0d0b1a'
const FRAMES = 75

const round = v => +v.toPrecision(4)
const range = n => Array.from({ length: n }, (_, i) => i)

/** Seeded random numbers, so the effects look the same on every start. */
function random (seed) {
    return () => {
        seed = seed + 0x6D2B79F5 | 0
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
        return ((t ^ t >>> 14) >>> 0) / 2 ** 32
    }
}

/** `cut(i)` returns the cut-outs of frame i, `light(i)` its white highlights; `scaled` uses 200×37 coordinates that stretch with the tab. */
function film ({ defs = '', cut, light, scaled, cap = 'butt' }) {
    const box = scaled ? ' viewBox="0 0 200 37" preserveAspectRatio="none"' : ''
    const frames = draw => range(FRAMES).map(i =>
        `<svg y="${round(100 * i / FRAMES)}%" height="${round(100 / FRAMES)}%"${box}>${draw(i)}</svg>`).join('')
    const full = 'width="100%" height="100%"'
    return `<svg xmlns="http://www.w3.org/2000/svg" fill="none"><defs>${defs}</defs>` +
        `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" ${full}><rect ${full} fill="#fff"/><g stroke="#000" stroke-linecap="${cap}">${frames(cut)}</g></mask>` +
        `<rect ${full} fill="${BACKGROUND}" mask="url(#m)"/><g stroke="#fff">${light ? frames(light) : ''}</g></svg>`
}

// ---- Comets running along the edge ----

/** A dashed line around the tab's edge. The perimeter counts as 100, so the speed is even whatever the tab's width; `lead` is how far behind the head it starts. */
function track (inset, width, dash, opacity = 1, lead = 0) {
    return `<rect x="${inset}" y="${inset}" pathLength="100" stroke-width="${width}" stroke-dasharray="${dash}" stroke-opacity="${opacity}" ` +
        `style="width:calc(100% - ${2 * inset}px);height:calc(100% - ${2 * inset}px);stroke-dashoffset:calc(var(--p)*1px - ${round(lead)}px)"/>`
}

/** The tail: lines of different lengths, all starting at the head, stacked so that it gets brighter towards the head. */
const tail = layers => layers.map(([length, opacity]) => track(0, 4, `${length} ${100 - length}`, opacity)).join('')

/** Particles; each track is [inset, diameter, nearest to the head, farthest, count, opacity]. */
function particles (tracks, rand, spread) {
    return tracks.map(([inset, size, from, to, count, opacity]) => {
        const at = range(count).map(i => from + (to - from) * ((i + rand() * 0.8) / count) ** spread)
        const gaps = at.map((v, i) => round(i < count - 1 ? at[i + 1] - v : 100 - v + at[0]))
        return track(inset, size, gaps.map(gap => `0 ${gap}`).join(' '), opacity, at[0])
    }).join('')
}

const symbol = (id, content) => `<g id="${id}" stroke-linecap="${id === 'tail' ? 'butt' : 'round'}">${content}</g>`
const HEAD = symbol('head', track(0, 5, '.7 99.3'))

/** Place `ids` at `position` along the perimeter; clockwise ones are mirrored to keep the tail behind the head. */
const orbit = (position, clockwise, ...ids) =>
    `<g style="--p:-${round((position % 100 + 100) % 100)};transform-origin:50%"${clockwise ? ' transform="scale(-1 1)"' : ''}>` +
    ids.map(id => `<use href="#${id}"/>`).join('') + '</g>'

function comet () {
    const rand = random(7)
    const tracks = [[4, 3.7, 3.8, 10, 4, 1], [7, 3, 7, 14, 4, 0.95], [5, 2.7, 8, 20, 7, 0.88], [9, 2.3, 9.5, 21, 5, 0.8], [6.5, 2, 17, 32, 7, 0.7], [4, 1.7, 22, 41, 7, 0.55]]
    const position = i => 100 - 100 * i / FRAMES
    return film({
        defs: symbol('tail', tail([[34, 0.08], [30, 0.09], [26, 0.1], [22.5, 0.12], [19, 0.14], [16, 0.16], [13, 0.2], [10.5, 0.24], [8, 0.3], [6, 0.36], [4, 0.45], [2.4, 0.6]])) +
            symbol('a', particles(tracks, rand, 1.35)) + symbol('b', particles(tracks, rand, 1.35)) + HEAD,
        // The two sets of particles alternate every 3 frames, which makes them twinkle
        cut: i => orbit(position(i), true, 'tail', Math.floor(i / 3) % 2 ? 'a' : 'b'),
        light: i => orbit(position(i), true, 'head'),
    })
}

/** Two comets running in opposite directions. */
function twins () {
    const position = i => 100 - 100 * i / FRAMES
    const both = (i, ...ids) => orbit(position(i), true, ...ids) + orbit(position(i) + 50, false, ...ids)
    return film({
        defs: symbol('tail', tail([[20, 0.12], [16, 0.16], [12.5, 0.2], [9.5, 0.26], [7, 0.32], [4.8, 0.4], [3, 0.55]])) +
            symbol('a', particles([[4, 3.4, 3.6, 8, 3, 1], [7, 2.6, 5.5, 12, 4, 0.85], [5, 1.9, 8, 18, 5, 0.65]], random(5), 1)) + HEAD,
        cut: i => both(i, 'tail', 'a'),
        light: i => both(i, 'head'),
    })
}

// ---- Rain ----

/** Near and far drops falling to the bottom edge, where near ones splash. Each drop falls a whole number of times per lap, so the strip loops seamlessly. */
function rain () {
    const rand = random(21)
    const drops = range(30).map(k => {
        const near = k % 5 < 3
        return {
            near, x: (k + rand() * 0.9) * 200 / 30, phase: rand(),
            cycles: (near ? 3 : 2) + Math.floor(rand() * 2), length: near ? 7 + rand() * 3 : 4 + rand() * 2,
        }
    })
    const FALL = 0.8
    return film({
        scaled: true, cap: 'round',
        cut: i => {
            let near = '', far = '', splash = ''
            for (const d of drops) {
                const t = (i / FRAMES * d.cycles + d.phase) % 1
                if (t < FALL) {
                    const y = t / FALL * (37 + d.length) - d.length
                    const top = Math.max(0, y), bottom = Math.min(36.5, y + d.length)
                    if (bottom - top > 0.6) {
                        const line = `M${d.x.toFixed(1)} ${top.toFixed(1)}v${(bottom - top).toFixed(1)}`
                        d.near ? near += line : far += line
                    }
                } else if (d.near) {
                    const v = (t - FALL) / (1 - FALL), dx = 1 + 3.6 * v, y = 35.8 - 19.8 * v * (1 - v)
                    splash += `M${(d.x - dx).toFixed(1)} ${y.toFixed(1)}h.01M${(d.x + dx).toFixed(1)} ${y.toFixed(1)}h.01`
                }
            }
            return `<path d="${near}" stroke-width="1.7" stroke-opacity=".95"/><path d="${far}" stroke-width="1.1" stroke-opacity=".5"/><path d="${splash}" stroke-width="1.9" stroke-opacity=".9"/>`
        },
    })
}

// ---- Equalizer ----

function equalizer () {
    const rand = random(3)
    const bars = range(20).map(k => ({ x: 5 + 10 * k, a: rand() * 6.3, b: rand() * 6.3, slow: 1 + Math.floor(rand() * 2), fast: 3 + Math.floor(rand() * 3) }))
    const height = (bar, i) => {
        const t = 2 * Math.PI * i / FRAMES
        return 1.2 + 7 * (0.5 + 0.3 * Math.sin(bar.slow * t + bar.a) + 0.2 * Math.sin(bar.fast * t + bar.b)) ** 1.6
    }
    return film({
        scaled: true,
        cut: i => `<path d="${bars.map(bar => `M${bar.x} 37v-${height(bar, i).toFixed(1)}`).join('')}" stroke-width="6"/>`,
        light: i => `<path d="${bars.map(bar => `M${bar.x - 3} ${(36.4 - height(bar, i)).toFixed(1)}h6`).join('')}" stroke-opacity=".85"/>`,
    })
}

// ---- Clock background ----

/** Corner brackets, and a light sweeping along the top and bottom in opposite directions; clock.js draws the digits. */
function clockFrame () {
    const brackets = '<path d="M10 3h-7v7M190 3h7v7M10 34h-7v-7M190 34h7v-7" stroke-width="1.2" stroke-opacity=".55"/>'
    return film({
        scaled: true, cap: 'round',
        cut: i => brackets + range(9).map(k => {
            const x = 14 + 172 * ((i / FRAMES - k * 0.012 + 1) % 1)
            return `<path d="M${(x - 3).toFixed(1)} 34h4M${(199 - x).toFixed(1)} 3h4" stroke-width="1.5" stroke-opacity="${(0.95 - 0.1 * k).toFixed(2)}"/>`
        }).join(''),
    })
}

/** In rotation order. The clock must stay last: clock.js relies on it to tell when it's the clock's turn. */
const EFFECTS = { comet, twins, rain, equalizer, clock: clockFrame }

module.exports = { BACKGROUND, FRAMES, EFFECTS }
