const { Injectable } = require('@angular/core')
const { ConfigProvider } = require('tabby-core')
const { EFFECTS } = require('./effects')

const DEFAULTS = {
    enabled: true,
    /** Effects in the rotation. */
    effects: Object.fromEntries(Object.keys(EFFECTS).map(name => [name, true])),
    /** Minutes each effect lasts. */
    effectMinutes: 5,
    /** Seconds per lap, which is also how often the color changes. */
    lapSeconds: 2.5,
    /** Color the title along with the effect. */
    titleColor: true,
}

class NeonTabsConfigProvider extends ConfigProvider {
    defaults = { neonTabs: DEFAULTS }
}
Injectable()(NeonTabsConfigProvider)

/** Number inputs can be cleared or set too low: use the default when empty, the minimum when too low. */
const atLeast = (min, value, fallback) => Math.max(min, Number(value) || fallback)

/** The saved settings as ready-to-use values; `names` lists the enabled effects in rotation order. */
function readOptions (saved) {
    return {
        names: saved.enabled ? Object.keys(EFFECTS).filter(name => saved.effects[name]) : [],
        effectMinutes: atLeast(1, saved.effectMinutes, DEFAULTS.effectMinutes),
        lapSeconds: atLeast(1, saved.lapSeconds, DEFAULTS.lapSeconds),
        titleColor: saved.titleColor,
    }
}

module.exports = { NeonTabsConfigProvider, readOptions }
