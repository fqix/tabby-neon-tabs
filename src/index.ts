import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import TabbyCoreModule, { ConfigProvider, ConfigService } from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'
import { startClock } from './clock'
import { NeonTabsConfigProvider, readOptions } from './config'
import { planTurns, startMarking, startShuffling } from './rotation'
import { NeonTabsSettingsTabComponent, NeonTabsSettingsTabProvider } from './settings'
import { setMaxSpeed, startSpeed } from './speed'
import { createStyle } from './style'

/** Tabby plugin entry: builds the tab effects' style from the settings and starts the clock and the speed control. */
@NgModule({
    imports: [CommonModule, FormsModule, TabbyCoreModule],
    providers: [
        { provide: ConfigProvider, useClass: NeonTabsConfigProvider, multi: true },
        { provide: SettingsTabProvider, useClass: NeonTabsSettingsTabProvider, multi: true },
    ],
    declarations: [NeonTabsSettingsTabComponent],
})
export default class NeonTabsModule {
    constructor (config: ConfigService) {
        const style = document.createElement('style')
        style.id = 'neon-tabs'
        document.head.append(style)
        let applied = ''
        const apply = (): void => {
            const { names, random, maxSpeed, ...options } = readOptions(config.store.neonTabs)
            setMaxSpeed(maxSpeed)
            // Fires on any Tabby setting; rebuild only when one of ours changed
            const key = JSON.stringify([names, random, options])
            if (key === applied) { return }
            applied = key
            const turns = planTurns(names, random)
            style.textContent = names.length ? createStyle(names, { ...options, turns }) : ''
        }
        config.ready$.subscribe(() => {
            apply()
            startClock()
            startSpeed()
            startMarking()
            startShuffling()
        })
        config.changed$.subscribe(apply)
    }
}
