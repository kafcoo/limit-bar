# limit-bar

Mod pro Claude Code (desktopová aplikace): pás nad polem pro psaní, který ukazuje zaplnění kontextu a **5hodinový a týdenní limit** plánu. Důraz je na tom, jestli limit spotřebováváš rychleji, nebo pomaleji, než běží čas.

Rozhraní modu je v angličtině (`Context`, `5h`, `Week`, `left`), tenhle popis je česky.

![wide](docs/wide.png)

![stacked](docs/stacked.png)

## Co to ukazuje

- **Context**: kolik z kontextového okna je zaplněno.
- **5h** a **Week**: kolik z limitu plánu ještě zbývá a kdy se obnoví.
- **Modrá značka** v liště je „teď". Značka říká, kolik z okna ještě zbývá času. Když výplň končí před značkou, spotřebováváš rychleji, než běží čas.
- **Tempo** (ve verzi pod sebou): `+12% under pace` znamená, že zbývá o 12 procentních bodů víc, než odpovídá zbývajícímu času. `−6% over pace` znamená předbíhání. Když by při tomto tempu limit došel dřív než reset, přidá se `runs out HH:MM`. Je to lineární odhad z dosavadní spotřeby a v prvních 5 % okna se nezobrazuje.
- **Rysky** v liště dělí 5h okno na hodiny a týdenní okno na dny.
- **Upozornění:** číslo se obarví oranžově při 90 % limitu nebo půl hodiny před resetem; při resetu se objeví krátká zpráva.

## Dvě rozložení

- **wide**: všechno v jednom řádku, nízké.
- **stacked**: tři řádky pod sebou s delšími lištami, tempem a projekcí.

Přepíná se tlačítkem `⇅` / `⇄` vedle `✕`, nebo příkazem `/bar`, který cykluje wide → stacked → hidden.

## Instalace

```bash
claude plugin marketplace add kafcoo/claude-limit-bar
claude plugin install limit-bar@limit-bar-mods
```

Potom restartuj aplikaci (zavřít úplně, ne jen znovu otevřít okno).

Aktualizace: `claude plugin marketplace update limit-bar-mods` a `claude plugin update limit-bar@limit-bar-mods`.

## Poznámky

- Hodnoty 5h a týdenního limitu ukazuje jen to, co Claude Code poskytne; u účtů bez těchto limitů se příslušné položky nezobrazí.
- Je to mod pro aplikační API, které se může měnit. Netestováno na jiných verzích, než jakou používám.
- Rozvržení je odladěné na jedno písmo, takže u jiného fontu se mohou sloupce lišit o půl znaku.

## Licence

MIT
