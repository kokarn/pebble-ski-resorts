# Ski Resorts — Pebble plugin

Swedish ski resort metrics for Pinion and other plugin watchfaces:
open lifts/runs, piste snow depth, new snow, temperature, wind and
forecast snowfall for a chosen resort.

## Metrics (source `ski/resort`)

| Property | Example | Notes |
|---|---|---|
| `lifts` | `11/15` | open/total + gauge |
| `runs` | `13/24` | open/total |
| `depth` | `70 cm` | piste snow depth + gauge |
| `new_snow` | `5 cm` | new snow last 24h + gauge |
| `temp` | `-3°` | current temperature |
| `wind` | `5 m/s` | current wind |
| `snow_3d` | `6 cm` | forecast snowfall next 3 days + gauge |
| `summary` | `Kungsberget 11/15 lifts -3° 70cm` | one-line summary |
| `name` | `Kungsberget` | chosen resort |

Resorts: Kungsberget, Bjursås, Romme Alpin, Sälen, Åre, Idre Fjäll,
Kläppen (pick in plugin settings).

## Data

Open lifts/runs and snow depth from Freeride.se snow reports
(SLAO snörapporten, updated daily); temperature/wind/forecast from
Open-Meteo (no API key). Refreshes hourly; last good reading is
served if a fetch fails.

## Build / test

```sh
cd plugin && node --test test/*.test.cjs
pebble build   # -> build/plugin.pbw
```

v0.1.0, built 2026-12-31 with Pebble SDK 4.44 / pebble-tool 5.5.1.
Live Freeride parsing verified for all seven resorts that day.
