# Accountable

A free, open-source desktop app for tracking and destroying your debt.

No accounts. No subscriptions. No cloud. Your data lives on your machine.

---

## Features

- **Debt tracker** — add, edit, mark paid off. Progress bars show how far you've come.
- **Payoff slider** — drag extra monthly payment to see your debt-free date move. Snowball or avalanche strategy.
- **Budget buckets** — set monthly limits per category, log expenses, see what you have left.
- **Net worth** — assets minus debts at a glance.
- **All local** — data stored as JSON in your app data directory. No internet required.

## Install

Download the latest release for your platform from the [Releases](../../releases) page.

- **Linux** — `.AppImage` (no install needed, just run it)
- **macOS** — `.dmg`
- **Windows** — `.msi` or `.exe`

## Build from source

**Prerequisites:**

- [Node.js](https://nodejs.org/) 18+
- [Rust](https://rustup.rs/) (stable)
- Linux: `sudo apt install libdbus-1-dev libwebkit2gtk-4.1-dev libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev pkg-config`

```bash
git clone https://github.com/yourname/accountable
cd accountable/frontend
npm install
cd ..
npx @tauri-apps/cli dev       # development (hot reload)
npx @tauri-apps/cli build     # production binary
```

The built binaries appear in `src-tauri/target/release/bundle/`.

## Data location

Your data is stored in the platform app data directory:

| Platform | Path |
|----------|------|
| Linux    | `~/.local/share/accountable/data.json` |
| macOS    | `~/Library/Application Support/accountable/data.json` |
| Windows  | `C:\Users\<name>\AppData\Roaming\accountable\data.json` |

Back it up by copying that file. Import it on another machine by replacing it.

## License

MIT
