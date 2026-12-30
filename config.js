const { Injectable } = require('@angular/core')
const { ConfigProvider } = require('tabby-core')
const { EFFECTS } = require('./effects')

const DEFAULTS = {
    enabled: true,
    /** `order` or `random` for a rotation, or the name of the only effect to show. */
    mode: 'order',
    /** Effects in the rotation. */
    effects: Object.fromEntries(Object.keys(EFFECTS).map(name => [name, true])),
    /** Minutes each effect lasts. */
    effectMinutes: 5,
    /** Seconds per lap, which is also how often the color changes. */
    lapSeconds: 2.5,
    /** Run faster the busier the CPU is, except for the clock: from `lapSeconds` per lap when idle to `fastLapSeconds` under full load. */
    followCpu: true,
    fastLapSeconds: 1.8,
    /** Color the title along with the effect. */
    titleColor: true,
}

class NeonTabsConfigProvider extends ConfigProvider {
    defaults = { neonTabs: DEFAULTS }
}
Injectable()(NeonTabsConfigProvider)

/** Number inputs can be cleared or set too low: use the default when empty, the minimum when too low. */
const atLeast = (min, value, fallback) => Math.max(min, Number(value) || fallback)

/** The saved settings as ready-to-use values; `names` lists the effects to show. */
function readOptions (saved) {
    const lapSeconds = atLeast(1, saved.lapSeconds, DEFAULTS.lapSeconds)
    const fastLapSeconds = atLeast(1.5, saved.fastLapSeconds, DEFAULTS.fastLapSeconds)
    const all = Object.keys(EFFECTS)
    return {
        names: !saved.enabled ? [] : all.includes(saved.mode) ? [saved.mode] : all.filter(name => saved.effects[name]),
        random: saved.mode === 'random',
        effectMinutes: atLeast(1, saved.effectMinutes, DEFAULTS.effectMinutes),
        lapSeconds,
        titleColor: saved.titleColor,
        /** Speed under full CPU load, relative to when idle. */
        maxSpeed: saved.followCpu ? Math.max(1, lapSeconds / fastLapSeconds) : 1,
    }
}

module.exports = { NeonTabsConfigProvider, readOptions }
