const { Component, Injectable } = require('@angular/core')
const { ConfigService } = require('tabby-core')
const { SettingsTabProvider } = require('tabby-settings')
const { readOptions } = require('./config')
const { nextEffect } = require('./rotation')

class NeonTabsSettingsTabComponent {
    static ctorParameters = () => [{ type: ConfigService }]

    effects = [
        ['comet', 'Comet', 'Runs along the edge of the tab, trailing particles'],
        ['twins', 'Twin comets', 'Two comets running in opposite directions'],
        ['rain', 'Rain', 'Drops falling and splashing at the bottom'],
        ['equalizer', 'Equalizer', 'Bars bouncing at the bottom'],
        ['runner', 'Pixel runner', 'A little hero jumping over obstacles and collecting coins, in place of the title'],
        ['fight', 'Sword fight', 'A swordsman taking on a crowd of stick figures, in place of the title'],
        ['clock', 'Clock', 'Replaces the title with a seven-segment clock that scrambles every 10 seconds; a comet sweeps by on the full minute'],
    ]

    constructor (config) { this.config = config }

    get cfg () { return this.config.store.neonTabs }

    get isRotating () { return !this.effects.some(([name]) => name === this.cfg.mode) }

    get options () { return readOptions(this.cfg) }

    save () { void this.config.save() }

    next () { nextEffect(this.options.effectMinutes * 60000) }
}
Component({
    host: { class: 'content-box' },
    template: `
<h3>Neon Tabs</h3>

<div class="form-line">
    <div class="header"><div class="title">Enabled</div><div class="description">Show effects on the active tab</div></div>
    <toggle [(ngModel)]="cfg.enabled" (ngModelChange)="save()"></toggle>
</div>

<ng-container *ngIf="cfg.enabled">
    <h3 class="mt-4">Effects</h3>
    <div class="form-line">
        <div class="header"><div class="title">Show</div><div class="description">Take turns, or always the same effect</div></div>
        <select class="form-control" [(ngModel)]="cfg.mode" (ngModelChange)="save()">
            <option value="order">Take turns in order</option>
            <option value="random">Take turns at random</option>
            <option *ngFor="let e of effects" [value]="e[0]">{{ e[1] }}</option>
        </select>
    </div>
    <ng-container *ngIf="isRotating">
        <div class="form-line" *ngFor="let e of effects">
            <div class="header"><div class="title">{{ e[1] }}</div><div class="description">{{ e[2] }}</div></div>
            <toggle [(ngModel)]="cfg.effects[e[0]]" (ngModelChange)="save()"></toggle>
        </div>
    </ng-container>

    <h3 class="mt-4">Timing and color</h3>
    <div class="form-line" *ngIf="isRotating">
        <div class="header"><div class="title">Time per effect (minutes)</div><div class="description">The next effect follows automatically</div></div>
        <input class="form-control" type="number" min="1" [(ngModel)]="cfg.effectMinutes" (ngModelChange)="save()">
        <button class="btn btn-secondary ms-3" [disabled]="options.names.length < 2" (click)="next()">Next effect</button>
    </div>
    <div class="form-line">
        <div class="header"><div class="title">Time per lap (seconds)</div><div class="description">The color changes on every lap; shorter laps use more CPU, minimum 1</div></div>
        <input class="form-control" type="number" min="1" step="0.5" [(ngModel)]="cfg.lapSeconds" (ngModelChange)="save()">
    </div>
    <div class="form-line">
        <div class="header"><div class="title">Speed follows CPU usage</div><div class="description">The busier the computer, the faster, from the time per lap above when idle to the fastest one below. The clock keeps its speed</div></div>
        <toggle [(ngModel)]="cfg.followCpu" (ngModelChange)="save()"></toggle>
    </div>
    <div class="form-line" *ngIf="cfg.followCpu">
        <div class="header"><div class="title">Fastest time per lap (seconds)</div><div class="description">Under full CPU load, minimum 1.5</div></div>
        <input class="form-control" type="number" min="1.5" step="0.1" [(ngModel)]="cfg.fastLapSeconds" (ngModelChange)="save()">
    </div>
    <div class="form-line">
        <div class="header"><div class="title">Color the title</div><div class="description">When off, the title stays white; the clock is always colored</div></div>
        <toggle [(ngModel)]="cfg.titleColor" (ngModelChange)="save()"></toggle>
    </div>
</ng-container>
`,
})(NeonTabsSettingsTabComponent)

class NeonTabsSettingsTabProvider extends SettingsTabProvider {
    id = 'neon-tabs'
    icon = 'magic'
    title = 'Neon Tabs'

    getComponentType () { return NeonTabsSettingsTabComponent }
}
Injectable()(NeonTabsSettingsTabProvider)

module.exports = { NeonTabsSettingsTabComponent, NeonTabsSettingsTabProvider }
