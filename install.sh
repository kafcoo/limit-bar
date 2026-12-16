#!/usr/bin/env bash
# limit-bar installer: the app mod, the terminal status line, or both.
#
#   bash install.sh --mod            # desktop app: bar above the prompt (plugin)
#   bash install.sh --statusline     # terminal: one-row status line
#   bash install.sh --both           # both; the mod hides itself in the terminal
#   bash install.sh                  # interactive menu
# Options: --dry-run (print only, change nothing), --force (replace an existing statusLine)
set -euo pipefail

REPO="kafcoo/limit-bar"
RAW="https://raw.githubusercontent.com/$REPO/main"
CLAUDE_DIR="${CLAUDE_DIR:-$HOME/.claude}"
SETTINGS="$CLAUDE_DIR/settings.json"
TARGET="$CLAUDE_DIR/statusline.sh"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || true)"

WHAT="" DRY=0 FORCE=0
for a in "$@"; do
  case "$a" in
    --mod) WHAT=mod ;;
    --statusline) WHAT=statusline ;;
    --both) WHAT=both ;;
    --dry-run) DRY=1 ;;
    --force) FORCE=1 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "Unknown option: $a (try --help)" >&2; exit 2 ;;
  esac
done

if [ -z "$WHAT" ]; then
  if [ -t 0 ]; then
    echo "What do you want to install?"
    echo "  1) Mod for the desktop app (bar above the prompt)"
    echo "  2) Status line for the terminal (one row at the bottom)"
    echo "  3) Both (the mod hides itself in the terminal)"
    printf "Choice [1-3]: "
    read -r c
    case "$c" in 1) WHAT=mod ;; 2) WHAT=statusline ;; 3) WHAT=both ;; *) echo "Cancelled."; exit 1 ;; esac
  else
    echo "No choice given. Use --mod, --statusline or --both (see --help)." >&2
    exit 2
  fi
fi

say() { echo "==> $*"; }
run() { if [ "$DRY" = 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }

install_mod() {
  command -v claude >/dev/null 2>&1 || { echo "The 'claude' command was not found; cannot install the mod." >&2; exit 1; }
  say "Installing the mod (plugin limit-bar)"
  run claude plugin marketplace add "$REPO"
  run claude plugin install limit-bar@limit-bar-mods
}

# Edit settings.json with python3 (backup first). $1 = "statusline" and/or "hide" actions.
edit_settings() {
  command -v python3 >/dev/null 2>&1 || { echo "python3 is required." >&2; exit 1; }
  if [ "$DRY" = 1 ]; then echo "[dry-run] would edit $SETTINGS: $*"; return; fi
  mkdir -p "$CLAUDE_DIR"
  [ -f "$SETTINGS" ] && cp "$SETTINGS" "$SETTINGS.bak-$(date +%Y%m%d%H%M%S)"
  SETTINGS="$SETTINGS" FORCE="$FORCE" ACTIONS="$*" python3 - <<'PY'
import json, os, sys
p = os.environ["SETTINGS"]
actions = os.environ["ACTIONS"].split()
try:
    d = json.load(open(p)) if os.path.exists(p) and os.path.getsize(p) else {}
except Exception as e:
    sys.exit("settings.json is not valid JSON, not touching it: %s" % e)
if "statusline" in actions:
    mine = {"type": "command", "command": "bash ~/.claude/statusline.sh"}
    cur = d.get("statusLine")
    if cur and cur != mine and os.environ["FORCE"] != "1":
        print("settings.json already has a different statusLine; kept it. Re-run with --force to replace.")
    else:
        d["statusLine"] = mine
        print("statusLine set.")
if "hide" in actions:
    d.setdefault("env", {})["LIMIT_BAR_TERMINAL"] = "hide"
    print("LIMIT_BAR_TERMINAL=hide set (the mod hides itself in the terminal).")
json.dump(d, open(p, "w"), indent=2, ensure_ascii=False)
open(p, "a").write("\n")
PY
}

install_statusline() {
  say "Installing the status line to $TARGET"
  if [ "$DRY" = 1 ]; then echo "[dry-run] would write $TARGET"; else
    mkdir -p "$CLAUDE_DIR"
    if [ -f "$TARGET" ]; then cp "$TARGET" "$TARGET.bak-$(date +%Y%m%d%H%M%S)"; fi
    if [ -n "$HERE" ] && [ -f "$HERE/statusline/statusline.sh" ]; then
      cp "$HERE/statusline/statusline.sh" "$TARGET"
    else
      curl -fsSL "$RAW/statusline/statusline.sh" -o "$TARGET"
    fi
    chmod +x "$TARGET"
  fi
}

case "$WHAT" in
  mod) install_mod ;;
  statusline) install_statusline; edit_settings statusline ;;
  both) install_mod; install_statusline; edit_settings statusline hide ;;
esac

say "Done. Restart Claude Code (quit it fully) for the change to take effect."
