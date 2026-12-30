import * as os from 'os'
import { currentEffect } from './rotation'

const SAMPLE_MS = 1000

/** Time spent by all cores since boot, in ms. */
function cpuTimes (): { total: number, idle: number } {
    const times = os.cpus().map(cpu => cpu.times)
    const total = times.reduce((sum, t) => sum + t.user + t.nice + t.sys + t.idle + t.irq, 0)
    return { total, idle: times.reduce((sum, t) => sum + t.idle, 0) }
}

/** Speed under full load, relative to when idle; 1 keeps the speed fixed. */
let maxSpeed = 1
let previous = cpuTimes()
/** CPU usage of the whole computer, 0 to 1, smoothed so that the speed doesn't jump. */
let load = 0

function update (): void {
    const current = cpuTimes()
    const elapsed = current.total - previous.total
    if (elapsed > 0) {
        load += (1 - (current.idle - previous.idle) / elapsed - load) / 2
    }
    previous = current

    const tab = document.querySelector('tab-header.active')
    if (!tab) { return }
    const speed = currentEffect(tab) === 'clock' ? 1 : 1 + (maxSpeed - 1) * load
    // The film and the colors change speed together, so that the color still changes at the start of a lap. The rotation keeps its own time.
    for (const animation of tab.getAnimations({ subtree: true }) as CSSAnimation[]) {
        if (['neon-film', 'neon-film-long', 'neon-color'].includes(animation.animationName)) {
            animation.playbackRate = speed
        }
    }
}

export const startSpeed = (): void => { setInterval(update, SAMPLE_MS) }

export const setMaxSpeed = (value: number): void => { maxSpeed = value }
