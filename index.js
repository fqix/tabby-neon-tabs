const { NgModule } = require('@angular/core')
const { CommonModule } = require('@angular/common')
const { FormsModule } = require('@angular/forms')
const { default: TabbyCoreModule, ConfigProvider, ConfigService } = require('tabby-core')
const { SettingsTabProvider } = require('tabby-settings')
const { startClock } = require('./clock')
const { NeonTabsConfigProvider, readOptions } = require('./config')
const { planTurns, startMarking, startShuffling } = require('./rotation')
const { NeonTabsSettingsTabComponent, NeonTabsSettingsTabProvider } = require('./settings')
const { setMaxSpeed, startSpeed } = require('./speed')
const { createStyle } = require('./style')

/** Tabby plugin entry: builds the tab effects' style from the settings and starts the clock and the speed control. */
class NeonTabsModule {
    static ctorParameters = () => [{ type: ConfigService }]

    constructor (config) {
        const style = document.createElement('style')
        style.id = 'neon-tabs'
        document.head.append(style)
        let applied = ''
        const apply = () => {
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
NgModule({
    imports: [CommonModule, FormsModule, TabbyCoreModule],
    providers: [
        { provide: ConfigProvider, useClass: NeonTabsConfigProvider, multi: true },
        { provide: SettingsTabProvider, useClass: NeonTabsSettingsTabProvider, multi: true },
    ],
    declarations: [NeonTabsSettingsTabComponent],
})(NeonTabsModule)

exports.default = NeonTabsModule
