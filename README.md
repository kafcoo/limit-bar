# limit-bar

🇨🇿 [Česky](#česky) · 🇬🇧 [English](#english)

![wide](docs/wide.png)

![stacked](docs/stacked.png)

---

## Česky

Dva malé nástroje pro Claude Code, které ukazují **zaplnění kontextu** a **5hodinový a týdenní limit** plánu, včetně toho, jestli limit spotřebováváš rychleji, nebo pomaleji, než běží čas. Jsou nezávislé, vyber si podle toho, kde Claude Code používáš:

| Používáš… | Nainstaluj | Co to je |
|---|---|---|
| **desktopovou aplikaci** | [mod `limit-bar`](limit-bar/README.md) | lišta nad polem pro psaní, dvě rozložení, příkaz `/bar` |
| **terminál** | [stavový řádek](statusline/README.md) | jeden řádek s lištami dole v terminálu |
| **obojí** | obojí | mod se v terminálu sám schová, aby se údaje nezdvojovaly |

### Instalace

Nejrychleji skriptem (zeptá se, co chceš, nebo zadej volbu):

```bash
curl -fsSL https://raw.githubusercontent.com/kafcoo/limit-bar/main/install.sh | bash -s -- --both
```

Místo `--both` můžeš dát `--mod` (aplikace) nebo `--statusline` (terminál). Skript před úpravou `settings.json` udělá zálohu, existující `statusLine` nepřepíše bez `--force` a s `--dry-run` jen vypíše, co by udělal.

Ručně:

```bash
# mod (aplikace)
claude plugin marketplace add kafcoo/limit-bar
claude plugin install limit-bar@limit-bar-mods
```

Stavový řádek (terminál) má ruční postup v [statusline/README.md](statusline/README.md).

Potom úplně restartuj Claude Code.

### Pro AI agenty

Pokud tě uživatel požádal o instalaci: zeptej se, jestli používá **aplikaci**, **terminál**, nebo **obojí**, a spusť `install.sh` s příslušnou volbou (`--mod`, `--statusline`, `--both`; bez zadání se skript neptá a skončí chybou). Před ostrým během můžeš použít `--dry-run`. Skript mění jen `~/.claude/settings.json` (se zálohou) a `~/.claude/statusline.sh`. Na závěr řekni uživateli, ať Claude Code úplně restartuje.

### Licence

MIT, viz [LICENSE](LICENSE).

---

## English

Two small tools for Claude Code that show **context window usage** and your **5-hour and weekly plan limits**, including whether you are using a limit up faster or slower than time passes. They are independent; pick by where you use Claude Code:

| You use… | Install | What it is |
|---|---|---|
| the **desktop app** | [`limit-bar` mod](limit-bar/README.md) | bar above the prompt, two layouts, `/bar` command |
| the **terminal** | [status line](statusline/README.md) | one row with bars at the bottom of the terminal |
| **both** | both | the mod hides itself in the terminal so the figures are not doubled |

### Install

Quickest with the script (it asks what you want, or pass a choice):

```bash
curl -fsSL https://raw.githubusercontent.com/kafcoo/limit-bar/main/install.sh | bash -s -- --both
```

Use `--mod` (app) or `--statusline` (terminal) instead of `--both`. The script backs up `settings.json` before editing it, does not overwrite an existing `statusLine` without `--force`, and with `--dry-run` only prints what it would do.

Manually:

```bash
# mod (app)
claude plugin marketplace add kafcoo/limit-bar
claude plugin install limit-bar@limit-bar-mods
```

The status line (terminal) has a manual setup in [statusline/README.md](statusline/README.md).

Then fully restart Claude Code.

### For AI agents

If the user asked you to install this: ask whether they use the **app**, the **terminal**, or **both**, and run `install.sh` with the matching option (`--mod`, `--statusline`, `--both`; with no option the script does not prompt and exits with an error). You can use `--dry-run` first. The script only changes `~/.claude/settings.json` (backed up) and `~/.claude/statusline.sh`. Finally, tell the user to fully restart Claude Code.

### License

MIT, see [LICENSE](LICENSE).
