# tabby-neon-tabs

Neon effects for the active [Tabby](https://tabby.sh) tab. By default the effect changes every 5 minutes, in order or at random, and the color on every lap, with the title in the same color. You can also stay with a single effect. The busier the CPU, the faster the effects run, except for the clock.

| Order | Effect |
| --- | --- |
| 1 | Comet: runs along the edge of the tab at an even speed, trailing particles |
| 2 | Twin comets: two comets running in opposite directions |
| 3 | Rain: drops falling and splashing at the bottom |
| 4 | Equalizer: bars bouncing at the bottom |
| 5 | Pixel runner: a little hero jumping over obstacles and collecting coins, in place of the title |
| 6 | Sword fight: a white swordsman taking on a crowd of black stick figures under a moonlit sky in the current color, in place of the title; repeats after six laps |
| 7 | Clock: replaces the title with a seven-segment clock that scrambles every 10 seconds; on the full minute a comet sweeps by and settles the digits |

Turning off **Enable animations** in Tabby's settings stops the effects too.

## Install

In Tabby: Settings → Plugins → search for `neon-tabs` → Install, then restart Tabby.

The effects are made for dark color schemes: the active tab always gets a dark background (`#0d0b1a`).

## Settings

Settings → **Neon Tabs**. Changes apply immediately and are stored under `neonTabs` in Tabby's `config.yaml`:

| Key | Default | |
| --- | --- | --- |
| `enabled` | `true` | Show the effects |
| `mode` | `order` | `order` or `random` for a rotation, or the key of the only effect to show, such as `fight` |
| `effects` | all `true` | Effects in the rotation: `comet` / `twins` / `rain` / `equalizer` / `runner` / `fight` / `clock` |
| `effectMinutes` | `5` | Minutes each effect lasts |
| `lapSeconds` | `2.5` | Seconds per lap; the color changes on every lap. Shorter laps use more CPU |
| `followCpu` | `true` | Speed up with the CPU usage of the whole computer, between `lapSeconds` when idle and `fastLapSeconds` under full load; the clock keeps its speed |
| `fastLapSeconds` | `1.8` | Seconds per lap under full CPU load, at least 1.5 |
| `titleColor` | `true` | Color the title along with the effect |

## Development

```bash
npm install --legacy-peer-deps  # the peer dependencies of Tabby's packages conflict
npm run build          # tsc -> dist/
npm run install-local  # build and copy into Tabby's plugins dir (macOS / Linux / Windows)
```

Then restart Tabby.

The sources are in `src`:

- `style.ts`: the colors (`COLORS`) and the style
- `effects.ts`: the effects. Add new ones to `EFFECTS`, in rotation order, and give them a name in `settings.ts`. An effect returns one film for a lap, or a list of films to play a different one on each lap, which are kept in a strip of their own. To hide the title, add the effect to the rule in `style.ts`
- `clock.ts`: the seven-segment clock
- `speed.ts`: follows the CPU usage

The background is `BACKGROUND` in `effects.ts`.

## License

MIT
