# joshfreeman.org

[joshfreeman.org](https://joshfreeman.org) is a public site of 3D architecture, classical palaces, and European worldbuilding. Visitors can walk real palaces and imagined capitals in the browser or a VR headset, and read the civic plans that sit beside those models.

The live site is served from this repository with GitHub Pages.

## Architecture on the site

The work is organized around a few durable ideas:

- **Walkable 3D places.** Rome, the Hofburg in Vienna, Washington, D.C., and other cities and palaces are rebuilt as models you can enter, not only view from outside.
- **Classical axial planning.** Grand malls, palace axes, and civic cores follow the lineage that runs from Renaissance Rome through Versailles and Washington, D.C.
- **Real geography under imagined plans.** Coordinates, river channels, rail, and flood lines stay tied to the actual landscape.
- **A continental civic layer.** Capitals, maps, and a parliament model sit on the same public site as the 3D worlds.

Start at the [home page](https://joshfreeman.org/), the [3D / VR world map](https://joshfreeman.org/vr/?spot=world), or the [projects index](https://joshfreeman.org/projects/).

## Danubia

**[Danubia](https://joshfreeman.org/danubia/)** is a concept proposal for the Diamond’s eastern administrative city, responsible for administering Europe from the Austria–Slovakia–Hungary Danube tri-border (`48.0067° N, 17.1605° E`). The Diamond is the ten-mile federal district described on the [United States page](https://joshfreeman.org/us/), with its south corner at Jones Point. The proposal is shared administration, not conquest or annexation.

The city plan is a **16 × 16 km diamond** (256 km²) registered as its own district, **DN0**. It is designed as a *sui generis* territory, in the spirit of Washington, D.C. and Canberra, so no single host state owns the seat.

The master plan covers:

- A **Parliamentary Triangle** on Capitol Island, with Senate and House hemicycles, an Executive Palace, and a Supreme Court
- A **4.4 km Grand European Mall** and a classical limestone civic core
- **The Danube Bastion**, a rusticated riverfront of limestone, granite steps, and a vaulted watergate
- **Five-layer flood defense** aligned to the real Danube, Old Danube, and Mosoni-Duna
- A **10-year European Residence Act** for building the capital in stages
- A **Danube Social Compact** concept: the European administration of social security, run from Danubia, with one account for retirement, disability, and survivors
- Downloadable PDFs and a 3D / WebXR view of the diamond

Open the presentation at [joshfreeman.org/danubia](https://joshfreeman.org/danubia/). From that page you can drag a 2D **Today vs. Proposed Danubia** slider, copy a share link, and opt in to [Walk in 3D](https://vr.joshfreeman.org/?spot=danubia).

## All-Europe Parliament

**[The All-Europe Parliament](https://joshfreeman.org/danubia/parliament/)** seats Europe by official statistical macroregions. **DN0 Danubia** remains the non-voting chair.

The chamber uses **146 NUTS-1 or equivalent constituencies** across **50 European countries**:

- EU-27: 92 NUTS-1 regions, full voting
- United Kingdom: 12 ITL1 regions
- Ukraine: 9 Order No. 216 macroregions
- Russia: 12 economic regions, with Asian Russia shown separately
- One constituency for most other European countries, including EFTA, the Western Balkans, Moldova, Belarus, the Caucasus, European Turkey, and the microstates

![All-Europe NUTS-1 map of the Danubia Parliament](danubia/parliament/assets/all-europe-parliament-map.png)

*All-Europe NUTS-1 map. Gold marks DN0 Danubia. Insets show the Azores, Madeira, the Canary Islands, and Asian Russia.*

### Seat rules

The parliament is bicameral.

| Chamber | Rule | Seats |
| --- | --- | ---: |
| Senate of Regions | 1–2–3 ladder by constituency population | **417** |
| House of Citizens | Floor of 3, then Sainte-Laguë; 5 seats per constituency overall | **730** |
| Total | Senate + House | **1,147** |

Senate ladder:

| Population | Senate seats |
| --- | ---: |
| Under 100,000 | 1 |
| 100,000 to 999,999 | 2 |
| 1,000,000 or more | 3 |

EU-27 internal taxes, budgets, and directives keep a **Double-Lock**: a majority of the **92 EU NUTS-1 benches** and a majority of the **27 member states**. Those 92 EU constituencies hold **267 Senate seats**. Associate European constituencies speak in the continental chamber and do not vote on those internal EU acts.

## Open dataset

The parliament map and seat tables are published as open files in this repository.

| File | What it contains |
| --- | --- |
| [`danubia/parliament/constituencies.json`](danubia/parliament/constituencies.json) | Constituency directory, populations, Senate and House seats, bloc colors, and chamber totals |
| [`danubia/parliament/europe-nuts1.geojson`](danubia/parliament/europe-nuts1.geojson) | Matching GeoJSON polygons for the 146 constituencies |
| [`danubia/parliament/assets/all-europe-parliament-map.png`](danubia/parliament/assets/all-europe-parliament-map.png) | Static all-Europe map preview |

`constituencies.json` records:

- **50** countries and **146** constituencies
- **DN0** as a non-voting federal district chair
- Per-row `senate`, `house`, and `total_seats`, with `total_seats = senate + house`
- Chamber totals of **417** Senate, **730** House, and **1,147** seats
- Population sources such as Eurostat, ONS, Rosstat, and national statistical offices

The interactive parliament page loads both data files in the browser.

## Check the dataset locally

GitHub Actions runs a short Python check on every push and pull request. The same script runs locally with the standard library only:

```bash
python3 scripts/validate_site.py
```

It confirms that `constituencies.json` parses, that the 146 rows across 50 countries follow the Senate ladder, that seat totals add up, and that the core pages and map image are present and non-empty.

## Repository layout

```text
index.html                          Home page
danubia/index.html                  Danubia master plan
danubia/parliament/                 All-Europe Parliament map and seat model
danubia/parliament/constituencies.json
danubia/parliament/europe-nuts1.geojson
scripts/validate_site.py            Dataset and core-page check
.github/workflows/site-check.yml    GitHub Actions CI
```
