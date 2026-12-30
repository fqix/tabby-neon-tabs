import { Injectable } from '@angular/core'
import { ConfigProvider } from 'tabby-core'
import { EFFECTS } from './effects'

/** The settings as saved under `neonTabs`. */
export interface NeonTabsConfig {
    enabled: boolean
    /** `order` or `random` for a rotation, or the name of the only effect to show. */
    mode: string
    /** Effects in the rotation. */
    effects: Record<string, boolean>
    /** Minutes each effect lasts. */
    effectMinutes: number
    /** Seconds per lap, which is also how often the color changes. */
    lapSeconds: number
    /** Run faster the busier the CPU is, except for the clock: from `lapSeconds` per lap when idle to `fastLapSeconds` under full load. */
    followCpu: boolean
    fastLapSeconds: number
    /** Color the title along with the effect. */
    titleColor: boolean
}

export interface Options {
    names: string[]
    random: boolean
    effectMinutes: number
    lapSeconds: number
    titleColor: boolean
    /** Speed under full CPU load, relative to when idle. */
    maxSpeed: number
}

const DEFAULTS: NeonTabsConfig = {
    enabled: true,
    mode: 'order',
    effects: Object.fromEntries(Object.keys(EFFECTS).map(name => [name, true])),
    effectMinutes: 5,
    lapSeconds: 2.5,
    followCpu: true,
    fastLapSeconds: 1.8,
    titleColor: true,
}

@Injectable()
export class NeonTabsConfigProvider extends ConfigProvider {
    defaults = { neonTabs: DEFAULTS }
}

/** Number inputs can be cleared or set too low: use the default when empty, the minimum when too low. */
const atLeast = (min: number, value: unknown, fallback: number): number => Math.max(min, Number(value) || fallback)

/** The saved settings as ready-to-use values; `names` lists the effects to show. */
export function readOptions (saved: NeonTabsConfig): Options {
    const lapSeconds = atLeast(1, saved.lapSeconds, DEFAULTS.lapSeconds)
    const fastLapSeconds = atLeast(1.5, saved.fastLapSeconds, DEFAULTS.fastLapSeconds)
    const all = Object.keys(EFFECTS)
    return {
        names: !saved.enabled ? [] : all.includes(saved.mode) ? [saved.mode] : all.filter(name => saved.effects[name]),
        random: saved.mode === 'random',
        effectMinutes: atLeast(1, saved.effectMinutes, DEFAULTS.effectMinutes),
        lapSeconds,
        titleColor: saved.titleColor,
        maxSpeed: saved.followCpu ? Math.max(1, lapSeconds / fastLapSeconds) : 1,
    }
}
