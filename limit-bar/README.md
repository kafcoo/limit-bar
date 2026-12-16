# limit-bar (mod)

[← Rozcestník / Overview](../README.md)

🇨🇿 [Česky](#česky) · 🇬🇧 [English](#english)

![wide](../docs/wide.png)

![stacked](../docs/stacked.png)

---

## Česky

Mod pro Claude Code (desktopová aplikace): pás nad polem pro psaní, který ukazuje zaplnění kontextu a **5hodinový a týdenní limit** plánu. Důraz je na tom, jestli limit spotřebováváš rychleji, nebo pomaleji, než běží čas.

Rozhraní modu je v angličtině (`Context`, `5h`, `Week`, `left`).

### Co to ukazuje

- **Context**: kolik z kontextového okna je zaplněno.
- **5h** a **Week**: kolik z limitu plánu ještě zbývá a kdy se obnoví.
- **Modrá značka** v liště je „teď". Značka říká, kolik z okna ještě zbývá času. Když výplň končí před značkou, spotřebováváš rychleji, než běží čas.
- **Tempo** (ve verzi pod sebou): `+12% under pace` znamená, že zbývá o 12 procentních bodů víc, než odpovídá zbývajícímu času. `−6% over pace` znamená předbíhání. Když by při tomto tempu limit došel dřív než reset, přidá se `runs out HH:MM`. Je to lineární odhad z dosavadní spotřeby a v prvních 5 % okna se nezobrazuje.
- **Rysky** v liště dělí 5h okno na hodiny a týdenní okno na dny.
- **Upozornění:** číslo se obarví oranžově při 90 % limitu nebo půl hodiny před resetem; při resetu se objeví krátká zpráva.

### Dvě rozložení

- **wide**: všechno v jednom řádku, nízké.
- **stacked**: tři řádky pod sebou s delšími lištami, tempem a projekcí.

Přepíná se tlačítkem `⇅` / `⇄` vedle `✕`, nebo příkazem `/bar`, který cykluje wide → stacked → hidden.

### Instalace

```bash
claude plugin marketplace add kafcoo/limit-bar
claude plugin install limit-bar@limit-bar-mods
```

Nebo rychle přes [instalační skript](../README.md#instalace--install). Potom restartuj aplikaci (zavřít úplně, ne jen znovu otevřít okno).

Aktualizace: `claude plugin marketplace update limit-bar-mods` a `claude plugin update limit-bar@limit-bar-mods`.

### Jen v aplikaci, ne v terminálu

Mod se kreslí i v terminálovém Claude Code (CLI). Pokud tam používáš stavový řádek ([statusline](../statusline)) a nechceš údaje dvakrát, přidej do `~/.claude/settings.json`:

```json
{ "env": { "LIMIT_BAR_TERMINAL": "hide" } }
```

Mod se pak schová v terminálu a zůstane v desktopové aplikaci. Aplikaci pozná podle `CLAUDE_CODE_ENTRYPOINT=claude-desktop`.

### Poznámky

- Hodnoty 5h a týdenního limitu ukazuje jen to, co Claude Code poskytne; u účtů bez těchto limitů se příslušné položky nezobrazí.
- Je to mod pro aplikační API, které se může měnit. Netestováno na jiných verzích, než jakou používám.
- Rozvržení je odladěné na jedno písmo, takže u jiného fontu se mohou sloupce lišit o půl znaku.

### Licence

MIT, viz [LICENSE](../LICENSE).

---

## English

A mod for Claude Code (desktop app): a bar above the prompt box showing context window usage and your **5-hour and weekly plan limits**. The focus is on whether you are using up a limit faster or slower than time passes.

### What it shows

- **Context**: how much of the context window is filled.
- **5h** and **Week**: how much of the plan limit is left and when it resets.
- **Blue marker** on a bar is "now": how much of the window's time is left. If the fill ends before the marker, you are spending faster than time passes.
- **Pace** (stacked layout): `+12% under pace` means 12 percentage points more is left than the remaining time would suggest. `−6% over pace` means you are spending ahead of schedule. If the limit would run out before the reset at the current pace, `runs out HH:MM` is added. It is a linear estimate from usage so far and is not shown during the first 5% of the window.
- **Ticks** split the 5h window into hours and the weekly window into days.
- **Alerts:** the figure turns orange at 90% of a limit or within 30 minutes of a reset; a short toast appears when a reset happens.

### Two layouts

- **wide**: everything on one compact row.
- **stacked**: three rows with longer bars, pace and projection.

Switch with the `⇅` / `⇄` button next to `✕`, or with the `/bar` command, which cycles wide → stacked → hidden.

### Install

```bash
claude plugin marketplace add kafcoo/limit-bar
claude plugin install limit-bar@limit-bar-mods
```

Then restart the app (quit it completely, not just reopen the window).

Update: `claude plugin marketplace update limit-bar-mods` and `claude plugin update limit-bar@limit-bar-mods`.

### App only, not in the terminal

The mod also renders in terminal Claude Code (CLI). If you use a status line there ([statusline](../statusline)) and do not want the figures twice, add this to `~/.claude/settings.json`:

```json
{ "env": { "LIMIT_BAR_TERMINAL": "hide" } }
```

The mod then hides itself in the terminal and stays in the desktop app. It detects the app by `CLAUDE_CODE_ENTRYPOINT=claude-desktop`.

### Notes

- The 5h and weekly values are only what Claude Code provides; for accounts without these limits the items are not shown.
- This is a mod for an app API that may change. Not tested on versions other than the one I use.
- The layout was tuned on one font, so with another font columns may differ by half a character.

### License

MIT, see [LICENSE](../LICENSE).
