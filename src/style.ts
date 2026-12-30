import { Options } from './config'
import { BACKGROUND, EFFECTS, FRAMES, range } from './effects'

/** One color per lap. */
const COLORS = ['#00e5ff', '#ff3dac', '#ffe14d', '#4df0b4', '#5c9dff', '#b57bff']

const TABS = 'app-root .main.content .tab-bar > .tabs tab-header'
const TAB = `${TABS}.active`
const SHOW = '.current-tab-indicator::before'
const SHOW_LONG = '.current-tab-indicator::after'

type StyleOptions = Pick<Options, 'effectMinutes' | 'lapSeconds' | 'titleColor'> & { turns?: string[] }

/** `names` are the effects to show, at least one, and `turns` the order they take turns in; `lapSeconds` is the time per lap, which is also how often the color changes. */
export function createStyle (names: string[], { turns = names, effectMinutes, lapSeconds, titleColor }: StyleOptions): string {
    const effects = names.map(name => ({ name, films: [EFFECTS[name]()].flat() }))
    // Effects with several laps have a strip of their own, as a longer strip costs more to draw; their place in the first one is empty
    const long = effects.filter(({ films }) => films.length > 1)
    const laps = Math.max(1, ...long.map(({ films }) => films.length))
    /** Escapes only what a quoted URL can't hold, as the films are long. */
    const url = (svg: string): string => `url("data:image/svg+xml,${svg.replaceAll('"', "'").replace(/[%#]/g, encodeURIComponent)}")`
    /** Background with the films from top to bottom. */
    const strip = (films: (string | false)[]): string => films.map((svg, i) =>
        svg && `${url(svg)} 0 ${i && 100 * i / (films.length - 1)}% / 100% ${100 / films.length}% no-repeat`).filter(Boolean).join(', ') || 'none'
    const band = (colors: string[]): string => `linear-gradient(${colors.map((c, i) => `${c} ${100 * i / colors.length}% ${100 * (i + 1) / colors.length}%`).join(', ')})`
    const color = `neon-color ${lapSeconds * COLORS.length}s steps(${COLORS.length}) var(--lap, 0s) infinite`
    const show = `${effectMinutes * 60 * turns.length}s step-end infinite`
    const showKeyframes = (place: (name: string) => string): string => turns.map((name, i) => `${100 * i / turns.length}% { translate: ${place(name)}; }`).join(' ')
    const height = (count: number): string => `${100 * FRAMES * count}%`
    const longHeight = height(laps * (long.length || 1))

    // Animations only move things, so the GPU composites them; animating colors or custom properties doubles the CPU usage.
    return `
@keyframes neon-color { to { transform: translateY(-100%); } }
@keyframes neon-film { to { transform: translateY(-${100 / effects.length}%); } }
@keyframes neon-show { ${showKeyframes(name => `0 ${-100 * names.indexOf(name) / names.length}%`)} }
@keyframes neon-film-long { to { transform: translateY(-${100 / (long.length || 1)}%); } }
@keyframes neon-show-long { ${showKeyframes(name => {
        const i = long.findIndex(effect => effect.name === name)
        return i < 0 ? '300vw 0' : `0 ${-100 * i / long.length}%`
    })} }

/* From bottom to top: color band, film strip, title */
${TAB} { position: relative; isolation: isolate; overflow: hidden; }
${TAB}::before {
    content: ''; position: absolute; z-index: -4; inset: 0 0 auto; height: ${100 * COLORS.length}%;
    background: ${band(COLORS)}; animation: ${color}; will-change: transform;
}
${TAB} .current-tab-indicator { position: absolute; z-index: auto; inset: 0; width: auto; height: auto; background: none !important; box-shadow: none !important; }
${TAB} ${SHOW} {
    content: ''; position: absolute; z-index: -3; inset: 0 0 auto; height: ${height(effects.length)};
    background: ${strip(effects.map(({ films }) => films.length === 1 && films[0]))};
    animation: neon-film ${lapSeconds}s steps(${FRAMES}) infinite, neon-show ${show}; will-change: transform, translate;
}
/* Always there, so that both rotations start together */
${TAB} ${SHOW_LONG} {
    content: ''; position: absolute; z-index: -3; inset: 0 0 auto; height: ${longHeight};
    background: ${strip(long.flatMap(({ films }) => range(laps).map(lap => films[lap % films.length])))};
    animation: neon-film-long ${lapSeconds * laps}s steps(${FRAMES * laps}) infinite, neon-show-long ${show}; will-change: transform, translate;
}
/* Tabs start with different colors depending on their position */
${COLORS.slice(1).map((_, i) => `${TAB}:nth-of-type(${COLORS.length}n+${i + 2}) { --lap: ${-lapSeconds * (i + 1)}s; }`).join('\n')}

/* Hidden on the other tabs, but still counting, so that the rotation doesn't restart when switching back */
${TABS}:not(.active) .current-tab-indicator { display: block; visibility: hidden; }
${TABS}:not(.active) ${SHOW} { content: ''; position: absolute; inset: 0 0 auto; height: ${height(effects.length)}; animation: neon-show ${show}; will-change: translate; }
${TABS}:not(.active) ${SHOW_LONG} { content: ''; position: absolute; inset: 0 0 auto; height: ${longHeight}; animation: neon-show-long ${show}; will-change: translate; }

/* The darker of white text and the color band is the current color. Cyan's red is raised to the background's, which would otherwise get darker */
${TAB} .name {
    position: relative; color: #fff; text-shadow: none; background: ${BACKGROUND};
}
/* On hover, Tabby has its own mask here, which makes room for the buttons */
${TAB}:not(:hover) .name { mask-image: linear-gradient(transparent 1px, #000 4px, #000 calc(100% - 4px), transparent calc(100% - 1px)); }
${TAB} .name${titleColor ? '' : '[data-clock]'}::after {
    content: ''; position: absolute; inset: 0 0 auto; height: ${100 * COLORS.length}%; pointer-events: none;
    background: ${band(COLORS.map(c => c.replace('#00', '#1a')))}; mix-blend-mode: darken; animation: ${color}; will-change: transform;
}

/* These use the whole tab */
${TAB}:is([data-effect=runner], [data-effect=fight]) :is(.name, .index) { visibility: hidden; }

/* Clock: hide the title and the index, center the digits */
${TAB} .name[data-clock] {
    position: absolute; left: 16px; right: 16px; top: calc(50% - 12.5px); height: 25px; margin: 0; padding: 0;
    font-size: 0; mask-image: none !important; isolation: isolate;
}
${TAB} .name[data-clock] svg { position: absolute; inset: 2px 0; width: 100%; height: 21px; overflow: visible; fill: #fff; transform: skewX(-6deg); }
${TAB} .name[data-clock] svg + svg { z-index: 1; }
${TAB}:has(.name[data-clock]) .index { visibility: hidden; }
/* Make room for the buttons that Tabby shows on hover */
${TAB}:hover .name[data-clock] { right: 64px; }

/* No effects when Tabby's animations are off, rather than a frozen frame */
body.no-animations tab-header.active::before, body.no-animations tab-header ${SHOW}, body.no-animations tab-header ${SHOW_LONG}, body.no-animations tab-header.active .name::after { content: none !important; }
`
}
