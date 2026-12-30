// Each effect is a 75-frame film strip: one SVG with the frames stacked from top to bottom, which the style plays by shifting it frame by frame.
// It is a dark mask over the color band: cut-outs show the current color, so changing color needs no redraw. Highlights are painted on top, mostly in white.
export const BACKGROUND = '#0d0b1a'
export const FRAMES = 75

const round = (v: number): number => +v.toPrecision(4)
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)

/** Seeded random numbers, so the effects look the same on every start. */
function random (seed: number): () => number {
    return () => {
        seed = seed + 0x6D2B79F5 | 0
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
        return ((t ^ t >>> 14) >>> 0) / 2 ** 32
    }
}

/** Draws frame i as SVG. */
type Draw = (i: number) => string

interface Film {
    defs?: string
    cut: Draw
    light?: Draw
    scaled?: boolean
    cap?: 'butt' | 'round'
}

/** `cut(i)` returns the cut-outs of frame i, `light(i)` its white highlights; `scaled` uses 200×37 coordinates that stretch with the tab. */
function film ({ defs = '', cut, light, scaled, cap = 'butt' }: Film): string {
    const box = scaled ? ' viewBox="0 0 200 37" preserveAspectRatio="none"' : ''
    const frames = (draw: Draw): string => range(FRAMES).map(i =>
        `<svg y="${round(100 * i / FRAMES)}%" height="${round(100 / FRAMES)}%"${box}>${draw(i)}</svg>`).join('')
    const full = 'width="100%" height="100%"'
    return `<svg xmlns="http://www.w3.org/2000/svg" fill="none"><defs>${defs}</defs>` +
        `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" ${full}><rect ${full} fill="#fff"/><g stroke="#000" stroke-linecap="${cap}">${frames(cut)}</g></mask>` +
        `<rect ${full} fill="${BACKGROUND}" mask="url(#m)"/><g stroke="#fff">${light ? frames(light) : ''}</g></svg>`
}

// ---- Comets running along the edge ----

/** A dashed line around the tab's edge. The perimeter counts as 100, so the speed is even whatever the tab's width; `lead` is how far behind the head it starts. */
function track (inset: number, width: number, dash: string, opacity = 1, lead = 0): string {
    return `<rect x="${inset}" y="${inset}" pathLength="100" stroke-width="${width}" stroke-dasharray="${dash}" stroke-opacity="${opacity}" ` +
        `style="width:calc(100% - ${2 * inset}px);height:calc(100% - ${2 * inset}px);stroke-dashoffset:calc(var(--p)*1px - ${round(lead)}px)"/>`
}

/** The tail: lines of different lengths, all starting at the head, stacked so that it gets brighter towards the head. */
const tail = (layers: [length: number, opacity: number][]): string => layers.map(([length, opacity]) => track(0, 4, `${length} ${100 - length}`, opacity)).join('')

/** Particles on one track; nearest and farthest are distances to the head. */
type Particles = [inset: number, diameter: number, nearest: number, farthest: number, count: number, opacity: number]

function particles (tracks: Particles[], rand: () => number, spread: number): string {
    return tracks.map(([inset, size, from, to, count, opacity]) => {
        const at = range(count).map(i => from + (to - from) * ((i + rand() * 0.8) / count) ** spread)
        const gaps = at.map((v, i) => round(i < count - 1 ? at[i + 1] - v : 100 - v + at[0]))
        return track(inset, size, gaps.map(gap => `0 ${gap}`).join(' '), opacity, at[0])
    }).join('')
}

const symbol = (id: string, content: string): string => `<g id="${id}" stroke-linecap="${id === 'tail' ? 'butt' : 'round'}">${content}</g>`
const HEAD = symbol('head', track(0, 5, '.7 99.3'))

/** Place `ids` at `position` along the perimeter; clockwise ones are mirrored to keep the tail behind the head. */
const orbit = (position: number, clockwise: boolean, ...ids: string[]): string =>
    `<g style="--p:-${round((position % 100 + 100) % 100)};transform-origin:50%"${clockwise ? ' transform="scale(-1 1)"' : ''}>` +
    ids.map(id => `<use href="#${id}"/>`).join('') + '</g>'

function comet (): string {
    const rand = random(7)
    const tracks: Particles[] = [[4, 3.7, 3.8, 10, 4, 1], [7, 3, 7, 14, 4, 0.95], [5, 2.7, 8, 20, 7, 0.88], [9, 2.3, 9.5, 21, 5, 0.8], [6.5, 2, 17, 32, 7, 0.7], [4, 1.7, 22, 41, 7, 0.55]]
    const position = (i: number): number => 100 - 100 * i / FRAMES
    return film({
        defs: symbol('tail', tail([[34, 0.08], [30, 0.09], [26, 0.1], [22.5, 0.12], [19, 0.14], [16, 0.16], [13, 0.2], [10.5, 0.24], [8, 0.3], [6, 0.36], [4, 0.45], [2.4, 0.6]])) +
            symbol('a', particles(tracks, rand, 1.35)) + symbol('b', particles(tracks, rand, 1.35)) + HEAD,
        // The two sets of particles alternate every 3 frames, which makes them twinkle
        cut: i => orbit(position(i), true, 'tail', Math.floor(i / 3) % 2 ? 'a' : 'b'),
        light: i => orbit(position(i), true, 'head'),
    })
}

/** Two comets running in opposite directions. */
function twins (): string {
    const position = (i: number): number => 100 - 100 * i / FRAMES
    const both = (i: number, ...ids: string[]): string => orbit(position(i), true, ...ids) + orbit(position(i) + 50, false, ...ids)
    return film({
        defs: symbol('tail', tail([[20, 0.12], [16, 0.16], [12.5, 0.2], [9.5, 0.26], [7, 0.32], [4.8, 0.4], [3, 0.55]])) +
            symbol('a', particles([[4, 3.4, 3.6, 8, 3, 1], [7, 2.6, 5.5, 12, 4, 0.85], [5, 1.9, 8, 18, 5, 0.65]], random(5), 1)) + HEAD,
        cut: i => both(i, 'tail', 'a'),
        light: i => both(i, 'head'),
    })
}

// ---- Rain ----

/** Near and far drops falling to the bottom edge, where near ones splash. Each drop falls a whole number of times per lap, so the strip loops seamlessly. */
function rain (): string {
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

function equalizer (): string {
    const rand = random(3)
    const bars = range(20).map(k => ({ x: 5 + 10 * k, a: rand() * 6.3, b: rand() * 6.3, slow: 1 + Math.floor(rand() * 2), fast: 3 + Math.floor(rand() * 3) }))
    const height = (bar: typeof bars[number], i: number): number => {
        const t = 2 * Math.PI * i / FRAMES
        return 1.2 + 7 * (0.5 + 0.3 * Math.sin(bar.slow * t + bar.a) + 0.2 * Math.sin(bar.fast * t + bar.b)) ** 1.6
    }
    return film({
        scaled: true,
        cut: i => `<path d="${bars.map(bar => `M${bar.x} 37v-${height(bar, i).toFixed(1)}`).join('')}" stroke-width="6"/>`,
        light: i => `<path d="${bars.map(bar => `M${bar.x - 3} ${(36.4 - height(bar, i)).toFixed(1)}h6`).join('')}" stroke-opacity=".85"/>`,
    })
}

// ---- Pixel runner ----

/** Pixel art, 1.5px per pixel: `#` in the current color, `+` dimmer, `o` white. */
const PIXEL = 1.5
const HERO = [
    '...####...',
    '..######..',
    '..###o#o..',
    '..######..',
    '++.####...',
    '.++######.',
    '..######.#',
    '.#.####...',
]
const LEGS = {
    stride: ['...####...', '..##.###..', '.##....##.', '.#......#.'],
    pass: ['...####...', '...####...', '....###...', '....##....'],
    jump: ['...#####..', '.###..###.', '.#.....#..', '..........'],
}
const pixels = (rows: string[], char: string): string => rows.flatMap((row, y) => [...row].map((c, x) => c === char ? `M${x * PIXEL} ${y * PIXEL}h${PIXEL}v${PIXEL}h-${PIXEL}z` : '')).join('')

/** A little hero runs in place on the left while the level scrolls by; one lap is one level, so it loops seamlessly. */
function runner (): string {
    const LEVEL = 200, GROUND = 32, HERO_X = 30, HERO_HEIGHT = 12 * PIXEL
    const JUMP_FRAMES = 20, JUMP_HEIGHT = 13
    const PIPE = 74, CRATE = 174
    const levels = range(20).map(k => k * LEVEL)
    const bricks = levels.map(x => range(20).map(k => `M${x + 10 * k} 33h9v4h-9z`).join('')).join('')
    const pipes = levels.map(x => `M${x + PIPE} 23h15v3h-15zM${x + PIPE + 2} 27h11v5h-11z`).join('')
    const clouds = levels.map(x => [20, 120].map(at => `M${x + at} 9h15v-1.5h-1.5v-1.5h-3v-1.5h-6v1.5h-3v1.5h-1.5z`).join('')).join('')
    const crates = levels.map(x => `M${x + CRATE} 24h9v8h-9zm1.5 1.5v5h6v-5zm2 1.5h2v2h-2z`).join('')
    /** Above the obstacles, where the hero jumps. */
    const coins = [PIPE - 5, PIPE + 7, PIPE + 19, CRATE - 2, CRATE + 10]
    /** A spinning coin, 7px high: from the front with a slot, then ever narrower. */
    const COIN = ['m-2 0h4v1.5h1.5v4h-1.5v1.5h-4v-1.5h-1.5v-4h1.5zm1.25 2v3h1.5v-3z', 'm-2 0h4v7h-4z', 'm-.75 0h1.5v7h-1.5z', 'm-2 0h4v7h-4z']

    // The hero takes off so that the obstacle passes below at the top of the jump
    const jump = (i: number): number => {
        for (const obstacle of [PIPE + 7, CRATE + 4]) {
            const top = (obstacle - HERO_X - 5 * PIXEL) / LEVEL * FRAMES
            const t = (i - top + JUMP_FRAMES / 2 + FRAMES) % FRAMES / JUMP_FRAMES
            if (t < 1) { return 4 * JUMP_HEIGHT * t * (1 - t) }
        }
        return 0
    }
    const pose = (i: number): keyof typeof LEGS => jump(i) ? 'jump' : Math.floor(i / 4) % 2 ? 'stride' : 'pass'
    const hero = (i: number): string => `translate(${HERO_X} ${round(GROUND - HERO_HEIGHT - jump(i))})`
    const spin = (i: number): number => Math.floor(i / 5) % 4
    /** The coins of the level that the hero is in; he doesn't get to the others within a lap. */
    const coin = (i: number): string => coins.map(at => {
        const left = at - i / FRAMES * LEVEL
        const reached = left - HERO_X - 8 * PIXEL
        if (reached < -14) { return '' }
        // Spinning until the hero gets there, then a burst
        if (reached > 0) { return `M${round(left)} 2${COIN[spin(i)]}` }
        const d = 2 - reached / 3
        return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => `M${round(HERO_X + 9 * PIXEL + dx * d)} ${round(5 + dy * d)}h1.5v1.5h-1.5z`).join('')
    }).join('')
    const nextCoins = COIN.map((shape, k) => `<path id="coins${k}" d="${levels.slice(1).flatMap(x => coins.map(at => `M${x + at} 2${shape}`)).join('')}" fill-rule="evenodd"/>`).join('')

    const poses = Object.entries(LEGS).map(([name, legs]) =>
        `<g id="${name}"><path d="${pixels([...HERO, ...legs], '#')}"/><path d="${pixels(HERO, '+')}" fill-opacity=".5"/></g>`).join('')
    return film({
        defs: `<g id="level"><path d="M0 32h4000v1h-4000z"/><path d="${bricks}" fill-opacity=".35"/><path d="${pipes}"/><path d="${crates}" fill-rule="evenodd"/></g>${poses}${nextCoins}<path id="clouds" d="${clouds}" fill-opacity=".3"/><path id="eyes" d="${pixels(HERO, 'o')}"/>`,
        cut: i => `<g fill="#000" stroke="none" shape-rendering="crispEdges"><use href="#clouds" x="${round(-i / FRAMES * LEVEL / 2)}"/><use href="#level" x="${round(-i / FRAMES * LEVEL)}"/><use href="#coins${spin(i)}" x="${round(-i / FRAMES * LEVEL)}"/><path d="${coin(i)}" fill-rule="evenodd"/><use href="#${pose(i)}" transform="${hero(i)}"/></g>`,
        light: i => `<use href="#eyes" fill="#fff" stroke="none" shape-rendering="crispEdges" transform="${hero(i)}"/>`,
    })
}

// ---- Stick figures ----

type Point = [x: number, y: number]
type Limb = [upper: number, lower: number]

interface Pose {
    lean: number
    bend?: number
    arms: [Limb, Limb]
    legs: [Limb, Limb]
    weapon: number
}

/**
 * Poses of a stick figure. Limbs are [upper, lower] in degrees: 0 points down, 90 forward, 180 up;
 * `lean` tilts the body forward, and `bend` curls it up, or arches it back when negative. The front limbs come first, and the front hand holds the weapon.
 */
const POSES: Record<string, Pose> = {
    guard: { lean: 10, arms: [[45, 105], [-55, -125]], legs: [[36, -8], [-30, -46]], weapon: 146 },
    crouch: { lean: 14, arms: [[40, 100], [-60, -125]], legs: [[48, -18], [-14, -62]], weapon: 140 },
    raise: { lean: -16, arms: [[150, 212], [-45, -85]], legs: [[34, 0], [-34, -46]], weapon: 258 },
    slash: { lean: 34, arms: [[88, 66], [-75, -115]], legs: [[64, 4], [-52, -60]], weapon: 48 },
    sweep: { lean: 20, arms: [[98, 92], [-70, -105]], legs: [[54, 0], [-50, -58]], weapon: 92 },
    leap: { lean: 4, arms: [[150, 196], [-60, -100]], legs: [[70, -20], [20, -70]], weapon: 240 },
    thrust: { lean: 42, arms: [[90, 90], [-70, -60]], legs: [[72, 6], [-60, -66]], weapon: 91 },
    dash: { lean: 52, arms: [[-30, -50], [-50, -30]], legs: [[70, -30], [-40, -80]], weapon: -80 },
    charge: { lean: 20, arms: [[-20, 20], [60, 100]], legs: [[52, -14], [-24, -60]], weapon: -98 },
    finish: { lean: 38, arms: [[84, 78], [-62, -84]], legs: [[76, 4], [-54, -72]], weapon: 70 },
    kick: { lean: -30, arms: [[30, 80], [-70, -105]], legs: [[96, 94], [-14, -22]], weapon: 130 },
    whirl: { lean: 6, arms: [[92, 90], [-92, -90]], legs: [[34, -8], [-34, -40]], weapon: 92 },
    uppercut: { lean: -16, arms: [[142, 160], [-55, -35]], legs: [[44, 0], [-44, -52]], weapon: 150 },
    flat: { lean: -84, arms: [[100, 112], [-105, -95]], legs: [[84, 90], [64, 112]], weapon: 96 },
    low: { lean: 40, bend: 10, arms: [[-10, 10], [-60, -100]], legs: [[70, -30], [-30, -80]], weapon: -40 },
    coil: { lean: 28, bend: 12, arms: [[60, -40], [-50, -90]], legs: [[50, -16], [-30, -60]], weapon: -70 },
    draw: { lean: -6, arms: [[-60, 60], [70, 100]], legs: [[40, -20], [-36, -50]], weapon: 95 },
    chamber: { lean: -14, bend: 10, arms: [[40, 100], [-50, -100]], legs: [[110, -30], [-6, -14]], weapon: 160 },
    // Enemies
    runA: { lean: 34, bend: 6, arms: [[-60, 20], [60, 140]], legs: [[64, -16], [-40, -100]], weapon: 0 },
    runB: { lean: 34, bend: 6, arms: [[60, 140], [-60, 20]], legs: [[-40, -100], [64, -16]], weapon: 0 },
    arch: { lean: -34, bend: -34, arms: [[100, 150], [130, 175]], legs: [[50, 20], [20, -40]], weapon: 0 },
    fold: { lean: 24, bend: 48, arms: [[80, 100], [95, 80]], legs: [[70, 80], [50, 60]], weapon: 0 },
    limp: { lean: -50, bend: -26, arms: [[140, 190], [170, 215]], legs: [[70, 30], [30, -30]], weapon: 0 },
    kneel: { lean: 14, bend: 22, arms: [[20, 10], [-10, 0]], legs: [[60, -50], [0, -90]], weapon: 0 },
    prone: { lean: 87, bend: -4, arms: [[110, 120], [70, 95]], legs: [[-86, -92], [-80, -100]], weapon: 0 },
}
const GROUND = 32

/** Interpolates numbers, or (nested) lists of numbers. */
const mix = <T>(a: T, b: T, t: number): T =>
    (Array.isArray(a) ? a.map((v, k) => mix(v, (b as any)[k], t)) : a as number + (b as number - (a as number)) * t) as T

type Key = [frame: number, pose: string, x: number, height?: number, spin?: number, facing?: number]

interface FigureOptions {
    facing: number
    /** How far the weapon reaches behind and in front of the hand. */
    back: number
    front: number
}

interface Figure {
    limbs: Point[][]
    side: number
    head: Point
    tip: Point
    weapon: [Point, Point]
    hilt: [Point, Point]
}

/** The two keyframes around frame i, and the eased progress between them. */
function between (keys: Key[], i: number): [from: Key, to: Key, progress: number] {
    const next = keys.findIndex(([frame]) => frame > i), [from, to] = [keys[next - 1], keys[next]]
    const t = (i - from[0]) / (to[0] - from[0])
    return [from, to, t * t * (3 - 2 * t)]
}

/** Joints of a figure; keys are [frame, pose, x, height above the ground, spin, facing], facing 1 is right and -1 left. */
function figure (keys: Key[], i: number, { facing, back, front }: FigureOptions): Figure {
    const [[, poseA, ...a], [, poseB, ...b], t] = between(keys, i)
    const [lean, bend, arms, legs, weapon] = (['lean', 'bend', 'arms', 'legs', 'weapon'] as const)
        .map(part => mix(POSES[poseA][part] ?? 0, POSES[poseB][part] ?? 0, t)) as [number, number, Limb[], Limb[], number]
    const [x, height, spin, side] = [0, 0, 0, facing].map((v, k) => mix(a[k] ?? v, b[k] ?? v, t))
    const move = ([px, py]: Point, angle: number, length: number): Point => {
        const r = (angle + spin) * Math.PI / 180
        return [px + side * length * Math.sin(r), py + length * Math.cos(r)]
    }
    const limb = (from: Point, [upper, lower]: Limb, length: number): Point[] => {
        const joint = move(from, upper, length)
        return [from, joint, move(joint, lower, length)]
    }
    // Stand on the lowest foot, unless in the air
    const reach = Math.max(...legs.map(leg => limb([0, 0], leg, 6)[2][1]))
    const hip: Point = [x, GROUND - 1 - (height ? 11 : reach) - height]
    const up = 180 - lean, waist = move(hip, up + bend, 4.5), shoulder = move(waist, up - bend, 3.5)
    const limbs = [[hip, waist, move(waist, up - bend, 5)], ...arms.map(arm => limb(shoulder, arm, 4.4)), ...legs.map(leg => limb(hip, leg, 6))]
    const hand = limbs[1][2], hilt = move(hand, weapon, 1.6), tip = move(hand, weapon, front)
    return {
        limbs, side, head: move(waist, up - bend, 8), tip,
        weapon: [move(hand, weapon, back), tip], hilt: [move(hilt, weapon + 90, 1.7), move(hilt, weapon - 90, 1.7)],
    }
}

const line = (points: Point[]): string => 'M' + points.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')

const body = ({ limbs, head: [x, y] }: Figure): string =>
    `<path d="${limbs.map(line).join('')}" stroke-width="1.8"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" stroke-width="2"/>`

type FigureAt = (i: number) => Figure

/** The area that the outer half of a weapon has just swept, unless the figure turned around at once; `at(i)` returns the figure at frame i. */
function trail (at: FigureAt, i: number): string {
    const past = range(9).map(k => at(Math.max(0, i - k / 2)))
    return range(8).map(k => {
        const [now, before] = [past[k], past[k + 1]]
        const speed = Math.hypot(now.tip[0] - before.tip[0], now.tip[1] - before.tip[1])
        if (speed < 1.5 || Math.abs(now.side - before.side) === 2) { return '' }
        const inner = ({ weapon: [from, to] }: Figure): Point => mix(from, to, 0.45 + 0.05 * k)
        return `<path d="${line([now.tip, before.tip, inner(before), inner(now)])}Z" fill="currentColor" fill-opacity="${round(0.6 - 0.07 * k)}" stroke="none"/>`
    }).join('')
}

/** Shock waves running along the ground both ways from x, starting at `frame`. */
function shockWave (frame: number, x: number, i: number): string {
    const age = i - frame
    if (age < 0) { return '' }
    const bump = (at: number): string => `M${at - 3} 32l3 -3.5l3 3.5`
    return `<path d="${bump(x + 4 + age * 5)}${bump(x - 4 - age * 5)}" stroke-width="1.3" stroke-opacity="${round(1 - age / 32)}"/>`
}

const FLOOR = '<rect y="32" width="100%" height="1" fill="#000" fill-opacity=".6" stroke="none"/>'
/** Puts a scene of the given width in the middle of the tab, however wide the tab is. */
const stage = (width: number, content: string): string => `<svg x="50%" overflow="visible"><g transform="translate(${-width / 2} 0)">${content}</g></svg>`

// ---- Sword fight ----

/** Length of the whole fight, in frames; it is one long loop, cut into laps. */
const FIGHT = 6 * FRAMES

interface Move {
    poses: [windUp: string, strike: string]
    /** Distance to the enemy. */
    reach: number
    /** The slash. */
    arc?: [from: number, to: number, radius: number, flatness?: number]
    /** What happens to the enemy. */
    fate: Fate
    jump?: boolean
}

/** The swordsman's moves: he winds up slowly in the first pose, strikes within two frames and freezes in the second one. */
const MOVES: Record<string, Move> = {
    slash: { poses: ['raise', 'slash'], reach: 17, arc: [215, 40, 25], fate: 'launch' },
    upcut: { poses: ['low', 'uppercut'], reach: 14, arc: [10, 185, 25], fate: 'sky' },
    sweep: { poses: ['coil', 'sweep'], reach: 19, arc: [15, 170, 30, 0.45], fate: 'flip' },
    thrust: { poses: ['draw', 'thrust'], reach: 25, fate: 'launch' },
    kick: { poses: ['chamber', 'kick'], reach: 14, fate: 'launch' },
    stomp: { poses: ['raise', 'slash'], reach: 15, arc: [235, 25, 29], fate: 'bounce', jump: true },
}

type Flash = 'bright' | 'dark'
interface BlowOptions {
    /** Where a dash ends. */
    to?: number
    enemies?: number
    flash?: Flash
}
type Blow = [frame: number, move: string, side: number, x: number, options?: BlowOptions]

/** The fight; `side` is 1 for enemies from the right and -1 for those from the left. */
const SCRIPT: Blow[] = [
    [10, 'slash', 1, 30], [20, 'sweep', -1, 28], [30, 'kick', 1, 36], [41, 'upcut', 1, 44], [55, 'whirl', 1, 42], [69, 'thrust', -1, 34],
    [77, 'slash', -1, 24], [87, 'upcut', -1, 16], [104, 'stomp', 1, 50, { flash: 'bright', enemies: 2 }], [116, 'kick', -1, 44], [125, 'kick', 1, 46], [134, 'slash', 1, 54], [143, 'sweep', 1, 62],
    [169, 'dash', -1, 72, { to: -8, enemies: 3 }], [192, 'thrust', 1, 4], [201, 'slash', 1, 12], [210, 'upcut', 1, 22], [222, 'whirl', 1, 30],
    [235, 'slash', -1, 22], [242, 'sweep', -1, 15], [250, 'upcut', -1, 8], [266, 'stomp', 1, 36, { enemies: 1 }], [275, 'thrust', 1, 46], [285, 'kick', -1, 44], [294, 'slash', 1, 50],
    [303, 'sweep', -1, 46], [311, 'sweep', 1, 48], [319, 'slash', 1, 56], [330, 'whirl', -1, 54], [343, 'upcut', -1, 44], [351, 'kick', -1, 36], [361, 'slash', -1, 26],
    [388, 'dash', 1, -4, { to: 76, enemies: 4 }], [413, 'thrust', -1, 66], [422, 'slash', -1, 56], [431, 'kick', 1, 54], [440, 'upcut', -1, 44], [449, 'sweep', -1, 34],
]

type Fate = 'launch' | 'flip' | 'sky' | 'bounce' | 'fall'

/** What happens to an enemy hit at frame `t` and `x`, thrown to `side`: keys as those of `figure`. */
const FATES: Record<Fate, (t: number, x: number, side: number) => Key[]> = {
    launch: (t, x, side) => [[t, 'arch', x, 1], [t + 3, 'arch', x + side * 4, 3], [t + 10, 'limp', x + side * 34, 8, 40], [t + 16, 'flat', x + side * 54], [t + 20, 'flat', x + side * 60]],
    flip: (t, x, side) => [[t, 'fold', x, 1], [t + 3, 'fold', x + side * 3, 3], [t + 9, 'limp', x + side * 24, 9, 200], [t + 15, 'flat', x + side * 40, 0, 360], [t + 18, 'flat', x + side * 44, 0, 360]],
    sky: (t, x, side) => [[t, 'arch', x, 2], [t + 3, 'arch', x + side * 2, 7], [t + 9, 'limp', x + side * 9, 30, 240], [t + 14, 'limp', x + side * 14, 30, 400], [t + 22, 'flat', x + side * 22, 0, 720]],
    bounce: (t, x, side) => [[t, 'fold', x], [t + 3, 'flat', x + side * 5], [t + 8, 'limp', x + side * 16, 9, 60], [t + 14, 'flat', x + side * 28], [t + 17, 'flat', x + side * 31]],
    /** Cut by the dash: stands still for a moment, then falls. */
    fall: (t, x, side) => [[t, 'raise', x], [t + 11, 'raise', x], [t + 13, 'arch', x - side, 1], [t + 20, 'kneel', x - side * 2], [t + 26, 'prone', x - side * 5]],
}

interface Enemy {
    keys: Key[]
    /** Frames when it shows up, is hit and is gone. */
    from: number
    hit: number
    until: number
    side: number
}

/** An enemy running in from `side`, to be hit at frame `t` and `x`. */
function enemy (t: number, x: number, side: number, fate: Fate): Enemy {
    const steps: Key[] = range(6).map(k => [t - 26 + 4 * k, k % 2 ? 'runA' : 'runB', x + side * (118 - 21 * k)])
    const keys: Key[] = [...steps, [t - 1, 'raise', x + side * 1], ...FATES[fate](t, x, side)]
    return { keys, from: t - 26, hit: fate === 'fall' ? t + 12 : t, until: t + 52, side: -side }
}

type Arc = [frame: number, x: number, y: number, side: number, from: number, to: number, radius: number, flatness?: number]
type Hit = [frame: number, x: number, y: number, side: number]
/** A dark flash also has the start and the end of the dash. */
type FlashAt = [frame: number, flash: Flash, from?: number, to?: number]
type Landing = [frame: number, x: number]
type Charge = [from: number, to: number]

interface Plan {
    hero: Key[]
    enemies: Enemy[]
    arcs: Arc[]
    hits: Hit[]
    flashes: FlashAt[]
    landings: Landing[]
    charges: Charge[]
}

/** Expand the script into the keys of the swordsman, his enemies, and what the blows leave behind. */
function plan (): Plan {
    const hero: Key[] = [], enemies: Enemy[] = [], arcs: Arc[] = [], hits: Hit[] = [], flashes: FlashAt[] = [], landings: Landing[] = [], charges: Charge[] = []
    let facing = SCRIPT.at(-1)![2], end = SCRIPT.at(-1)![0] + 4 - FIGHT, at = SCRIPT.at(-1)![3]
    for (const [t, move, side, x, { to, enemies: count = 1, flash } = {} as BlowOptions] of SCRIPT) {
        const { poses, reach, arc, fate, jump } = MOVES[move] ?? {}
        const start = move === 'dash' ? t - 13 : jump ? t - 11 : Math.max(end + 1, t - 6)
        // Turn around at once, halfway to the next blow
        if (side !== facing) {
            const turn = (end + start) / 2, middle = (at + x) / 2
            hero.push([turn, 'guard', middle, 0, 0, facing], [turn, 'guard', middle, 0, 0, side])
        }
        const blow = (when: number, spot: number, from: number, how: Fate): void => {
            enemies.push(enemy(when, spot, from, how))
            hits.push([how === 'fall' ? when + 12 : when, spot, 15, from])
        }
        if (move === 'whirl') {
            hero.push([start, 'coil', x, 0, 0, side], [t - 2, 'coil', x, 0, 0, side], [t - 1, 'whirl', x, 0, 0, side], ...range(4).flatMap(k => [-1, 1].map((way): Key => [t - 1 + 2 * k, 'whirl', x, 0, 0, side * way * (k % 2 ? -1 : 1)])), [t + 8, 'sweep', x, 0, 0, side], [t + 10, 'sweep', x, 0, 0, side])
            arcs.push([t, x, 17, side, 5, 175, 30, 0.3], [t + 1, x, 17, -side, 5, 175, 30, 0.3], [t + 3, x, 15, side, 5, 175, 34, 0.3], [t + 4, x, 15, -side, 5, 175, 34, 0.3])
            blow(t, x + side * 19, side, 'flip'); blow(t + 2, x - side * 19, -side, 'flip')
            end = t + 10; at = x
        } else if (move === 'dash') {
            hero.push([start, 'charge', x, 0, 0, side], [t - 2, 'charge', x - side * 2, 0, 0, side], [t, 'finish', to!, 0, 0, side], [t + 14, 'finish', to! + side * 4, 0, 0, side])
            charges.push([start, t - 2])
            flashes.push([t, 'dark', x, to], [t + 12, 'bright'])
            range(count).forEach(k => blow(t, x + (to! - x) * (k + 0.8) / (count + 0.6), side, 'fall'))
            end = t + 15; at = to! + side * 4
        } else {
            if (jump) {
                hero.push([start, 'crouch', at, 0, 0, side], [t - 6, 'leap', (at + x) / 2, 6, 0, side], [t - 2, 'raise', x - side * 5, 5, 0, side])
                landings.push([t, x + side * 8])
            } else {
                hero.push([start, poses[0], x - side * 5, 0, 0, side], [t - 2, poses[0], x - side * 7, 0, 0, side])
            }
            hero.push([t, poses[1], x, 0, 0, side], [t + 4, poses[1], x + side * 1.5, 0, 0, side])
            if (arc) { arcs.push([t - 1, x + side * 2, 16, side, ...arc]) }
            range(count).forEach(k => blow(t + k, x + side * (reach + 13 * k), side, fate))
            if (flash) { flashes.push([t, flash]) }
            end = t + 4; at = x + side * 1.5
        }
        facing = side
    }
    // The fight is a loop
    const around = <T extends [number, ...unknown[]]>(keys: T[]): T[] => [-FIGHT, 0, FIGHT].flatMap(shift => keys.map(([t, ...rest]) => [t + shift, ...rest] as T))
    return {
        hero: around(hero), arcs: around(arcs), hits: around(hits), flashes: around(flashes), landings: around(landings),
        charges: [-FIGHT, 0, FIGHT].flatMap(shift => charges.map(([from, to]): Charge => [from + shift, to + shift])),
        enemies: [-FIGHT, 0, FIGHT].flatMap(shift => enemies.map(e => ({ ...e, keys: e.keys.map(([t, ...rest]) => [t + shift, ...rest]), from: e.from + shift, hit: e.hit + shift, until: e.until + shift }))),
    }
}

const stroke = (d: string, width: number, opacity: number): string => `<path d="${d}" stroke-width="${round(width)}" stroke-opacity="${round(opacity)}"/>`

/** Crescents that the blade leaves in the air: they flash up whole, then get thinner from behind. */
const crescents = (arcs: Arc[], t: number): string => arcs.map(([frame, x, y, side, from, to, radius, flat = 1]) => {
    const age = t - frame
    if (age < 0 || age > 6) { return '' }
    const start = mix(from, to, age < 2 ? 0 : (age - 1) / 8), half = Math.abs(to - start) * Math.PI / 360
    const point = (angle: number): Point => [side * radius * Math.sin(angle * Math.PI / 180), radius * Math.cos(angle * Math.PI / 180)]
    // The inner edge is a shallower arc between the same ends
    const chord = radius * Math.sin(half), height = Math.max(0.5, radius * (1 - Math.cos(half)) - (flat < 1 ? 6 : 8.5) * (1 - age / 7))
    const inner = (chord ** 2 + height ** 2) / (2 * height), large = height > inner ? 1 : 0
    const sweep = (to > from) === (side === 1) ? 0 : 1
    const [a, b] = [point(start), point(to)].map(p => p.map(v => v.toFixed(1)).join(' '))
    return `<path transform="translate(${x.toFixed(1)} ${y}) scale(1 ${flat})" d="M${a}A${radius} ${radius} 0 0 ${sweep} ${b}A${inner.toFixed(1)} ${inner.toFixed(1)} 0 ${large} ${1 - sweep} ${a}Z" fill="#fff" fill-opacity="${round(1 - (age / 7) ** 2)}" stroke="none"/>`
}).join('')

/** A burst where a blow lands. */
const bursts = (hits: Hit[], t: number): string => hits.map(([frame, x, y]) => {
    const age = t - frame
    if (age < 0 || age > 4) { return '' }
    const rays = range(9).map(k => {
        const a = k * 0.698 + frame, near = 2 + age * 2.6, far = near + (k % 3 ? 4 : 8) * (1 - age / 5)
        return line([[x + Math.cos(a) * near, y + Math.sin(a) * near], [x + Math.cos(a) * far, y + Math.sin(a) * far]])
    }).join('')
    return stroke(rays, 1.5, 1 - age / 6)
}).join('')

/** Splinters flying off to the side of the blow and falling to the ground. */
const splinters = (hits: Hit[], t: number): string => hits.map(([frame, x, y, side]) => {
    const age = t - frame
    if (age < 0 || age > 18) { return '' }
    return range(7).map(k => {
        const rand = random(frame * 7 + k + Math.round(x)), [vx, vy, turn] = [side * (0.8 + 3 * rand()), -2.6 + 3 * rand(), rand() * 3]
        const px = x + vx * age, py = Math.min(31, y + vy * age + 0.16 * age * age), a = turn + age * 0.6
        return stroke(line([[px, py], [px + 1.8 * Math.cos(a), py + 1.8 * Math.sin(a)]]), 1.2, 1 - age / 19)
    }).join('')
}).join('')

/** Afterimages of a figure moving fast. */
const ghosts = (at: FigureAt, t: number, count: number): string => range(count).map(n => {
    const k = n + 1
    const past = at(t - k * 0.8)
    return Math.abs(past.limbs[0][0][0] - at(t).limbs[0][0][0]) > 3.5 * k ? `<g stroke-opacity="${round(0.42 - 0.1 * k)}">${body(past)}</g>` : ''
}).join('')

/** Particles drawn to the sword that is held back, whose tip glows more and more. */
const gathering = (charges: Charge[], tip: Point, t: number): string => charges.map(([from, to]) => {
    if (t < from || t >= to) { return '' }
    const strength = (t - from) / (to - from), [x, y] = tip
    return range(14).map(k => {
        const near = (t / 9 + k * 0.37) % 1, a = k * 2.4, far = 24 * (1 - near)
        return stroke(line([far, far + 2.5].map(d => [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7])), 1.1, near * (0.5 + 0.5 * strength))
    }).join('') + stroke(`M${x.toFixed(1)} ${y.toFixed(1)}h.01`, 3 + 6 * strength + t % 2, 0.7)
}).join('')

/** The moon and falling petals. */
function scenery (): Draw {
    const rand = random(9)
    const petals = range(16).map(k => ({ x: (k + rand()) * 100 / 16, phase: rand(), sway: rand() * 6.3, size: 1.1 + rand() * 0.7 }))
    return i => '<circle cx="74%" cy="12" r="9" fill="#000" fill-opacity=".55" stroke="none"/>' + petals.map(({ x, phase, sway, size }) => {
        const t = (i / FRAMES + phase) % 1
        return `<svg x="${round(x)}%" overflow="visible">${stroke(`M${(3 * Math.sin(12 * t + sway) - 24 * t).toFixed(1)} ${(34 * t - 1).toFixed(1)}l1.1 .7`, size, 0.55 * Math.sin(Math.PI * t))}</svg>`
    }).join('')
}

/** A white swordsman against a crowd of black stick figures, under a sky in the current color. */
function swordFight (): string[] {
    const { hero, enemies, arcs, hits, flashes, landings, charges } = plan()
    const background = scenery()
    const swordsman = (t: number): Figure => figure(hero, t, { facing: 1, back: -1.5, front: 14 })
    const place = (t: number): number => swordsman(t).limbs[0][0][0]
    /** The view follows the swordsman halfway and a little late; heavy blows shake it and zoom in. */
    const view = (t: number, content: string): string => {
        const middle = range(13).reduce((sum, k) => sum + place(t + k - 8), 0) / 13
        const age = Math.min(...hits.map(([frame]) => t - frame).filter(v => v >= 0))
        const [shake, zoom] = [[1.8, 1.07], [-1.5, 1.05], [1, 1.03], [-0.6, 1.01]][age] ?? [0, 1]
        return stage(68, `<g stroke-linecap="round" stroke-linejoin="round" transform="translate(${((34 - middle) / 2 + shake).toFixed(1)} ${-shake / 2}) translate(${middle.toFixed(1)} 32) scale(${zoom}) translate(${-middle.toFixed(1)} -32)">${content}</g>`)
    }
    const flashAt = (t: number): FlashAt | undefined => flashes.find(([frame]) => t >= frame && t < frame + 3)
    const crowd = (t: number): string => enemies.filter(({ from, until }) => t >= from && t < until).map(({ keys, side, from, hit, until }) => {
        const at = (time: number): Figure => figure([...keys, [until + 1, keys.at(-1)![1], ...keys.at(-1)!.slice(2)] as Key], Math.max(keys[0][0], time), { facing: side, back: 0, front: 0 })
        // On wide tabs they show up within sight
        const fading = Math.min(1, (t - from + 1) / 5, (until - t) / 8)
        return `<g${fading < 1 ? ` opacity="${round(fading)}"` : ''}>${t > hit && t < hit + 14 ? ghosts(at, t, 1) : ''}${body(at(t))}</g>`
    }).join('')
    return range(FIGHT / FRAMES).map(lap => film({
        cut: i => {
            const t = lap * FRAMES + i, [, flash] = flashAt(t) ?? []
            // Heavy blows light up the whole sky, or put it out
            return `<rect width="100%" height="32.5" fill="#000" fill-opacity="${{ bright: 1, dark: 0.08 }[flash!] ?? 0.5}" stroke="none"/>` + (flash ? '' : background(i)) + FLOOR +
                view(t, landings.map(([frame, x]) => t - frame < 20 ? shockWave(frame, x, t) : '').join('') + gathering(charges, swordsman(t).tip, t) + splinters(hits, t))
        },
        light: i => {
            const t = lap * FRAMES + i, [frame, flash, from, to] = flashAt(t) ?? []
            const { weapon, hilt } = swordsman(t)
            const color = flash === 'bright' ? '#000' : '#fff'
            return view(t, `<g stroke="#000">${crowd(t)}</g><g stroke="${color}" color="${color}">${trail(swordsman, t)}${ghosts(swordsman, t, 3)}${body(swordsman(t))}` +
                `<path d="${line(weapon)}${line(hilt)}" stroke-width="1.4"/></g>` + crescents(arcs, t) + bursts(hits, t) +
                (flash === 'dark' ? stroke(`M${from} 17L${to} 15`, 3.2 - (t - frame!), 1) : ''))
        },
    }))
}

// ---- Clock background ----

/** Corner brackets, and a light sweeping along the top and bottom in opposite directions; clock.ts draws the digits. */
function clockFrame (): string {
    const brackets = '<path d="M10 3h-7v7M190 3h7v7M10 34h-7v-7M190 34h7v-7" stroke-width="1.2" stroke-opacity=".55"/>'
    return film({
        scaled: true, cap: 'round',
        cut: i => brackets + range(9).map(k => {
            const x = 14 + 172 * ((i / FRAMES - k * 0.012 + 1) % 1)
            return `<path d="M${(x - 3).toFixed(1)} 34h4M${(199 - x).toFixed(1)} 3h4" stroke-width="1.5" stroke-opacity="${(0.95 - 0.1 * k).toFixed(2)}"/>`
        }).join(''),
    })
}

/** In rotation order. An effect that differs from lap to lap returns one film per lap. */
export const EFFECTS: Record<string, () => string | string[]> = { comet, twins, rain, equalizer, runner, fight: swordFight, clock: clockFrame }
