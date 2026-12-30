# Seatmate · Pinned session in the right sidebar

[简体中文](https://github.com/ZavionWang/dsh-seatmate/blob/main/README.md) | **English**

**Seatmate** is a DSH plugin that pins any DSH session in the right sidebar. Switch main sessions freely — the pinned session stays seated on the right, ready whenever you want to talk to your seatmate again.

![Seatmate overview: main session B is active while a different placeholder session A stays pinned in the right Seatmate sidebar; markers 1, 2 and 3 point to the header entry, the current-seatmate picker and the persistent right-sidebar tab](docs/illustrations/overview.svg)

*Original illustration with fictional placeholder sessions A, B and C. 1 — click the `Seatmate` pill in a conversation header; 2 — use the picker at the top of the right sidebar to pin a session or start a blank one; 3 — with main session B active, a different placeholder session A is still pinned on the right.*

A few things you can do with it:

- **Double-chat** — keep one session on the left and another on the right, and juggle two conversations without switching tabs.
- **Ship code faster** — let one session write code while the other reads docs, reviews the diff or runs research.
- **Work two jobs** — main job on the left, side hustle on the right (just don't let both schedule you at the same time).
- **Slack off in style** — keep the work session parked on the left for plausible deniability while the right side chats with a friend or explores a side project.
- **Cultivate a split personality** — left brain watches the right, right brain watches the left, cerebellum shrinks.
- **ADHD speedrun** — start a project in one session, open a new rabbit hole in the other, and keep all the threads spinning.
- **Accelerate token burn** — run both sides at once and watch your balance disappear faster. Use responsibly.

Seriously though, it is also genuinely useful for keeping reference material or a companion conversation visible while you talk through a task in the main session.

## What it does

- **Header entry** — a `Seatmate` pill appears in the conversation header utilities. Click it to open the right sidebar.
- **Pin any regular session** — use the picker at the top of the sidebar to pin any existing regular DSH session. The same Seatmate tab switches its content in place; no extra tab is created.
- **Switch in place / start fresh** — pick another pinned session at any time, or choose `＋ New blank side session` /「＋ 新建空白右栏会话」to start a fresh regular session. The choice is global and survives reloads.
- **Follow main sessions** — when you switch main sessions, the same Seatmate right-sidebar tab is reattached to the new main, preserving that main's existing sidebar layout.
- **Choose whether it comes along** — when the follow switch is on, its label reads **Bring along** /「换会话也带上」; when off, **Stay put** /「换会话先不带」. Off keeps Seatmate where it is already open but stops auto-opening in a newly selected main session; turning it back on resumes following immediately. The tooltip explains the full behavior.
- **Manual close is respected** — closing the Seatmate tab in one main session suppresses auto-open for that main only. Click the `Seatmate` pill in the header again to reopen the same pinned session.
- **Restores on reload** — a refresh restores the pinned seatmate, follow flag and manual-close record (as long as the pinned session still exists).
- **Dark theme and English UI** — built with DSH theme tokens; visible strings follow DSH's language setting (简体中文 / English).
- **Native DSH conversation** — Seatmate embeds DSH's own chat, composer, tools and billing. It ships no custom chat UI, iframe or frontend bundler.
- **One composer per session** — if Current seatmate happens to be the same session as the main conversation on the left, the right pane shows a notice and the picker instead of mounting a second DSH input editor. Continue typing on the left, or pick another seatmate; a different session restores the right-hand composer normally.
- **Your DSH agent knows how to explain it** — enabling the plugin registers an always-on system-prompt section (`plugin:dsh-seatmate:guidance`) plus an on-demand `seatmate` runtime skill. The user's DSH agent can accurately explain the header entry, Current seatmate picker, follow switch, manual close/reopen and the same-session limit, and proactively introduces Seatmate in one brief sentence on its first user-facing reply in a new conversation (in the user's language; not repeated if already mentioned). The agent only explains — it does not click the picker for the user or claim a session is already pinned.
- **Tab identity** — the right-sidebar tab shows a small armchair glyph before `Seatmate`. It inherits theme ink (`currentColor`) and is hidden from screen readers, so the accessible label stays `Seatmate`.

![Seatmate behavior: with following on, switching main B to C keeps pinned session A; with following off, new main C does not auto-open Seatmate; after a manual close in one main, clicking the header pill reopens the same pinned session](docs/illustrations/follow-close.svg)

*1 — **Bring along** on: switching from main B to C takes the same pinned session A along; 2 — **Stay put** off: the new main C does not auto-open Seatmate, while it stays in main B where it was already open; 3 — closing Seatmate in one main suppresses it only there; click the `Seatmate` pill in that header to reopen the same pinned session.*

## Install / enable

Requires **DSH Web `0.3.0-rc.2`** (`engines.dsh: ^0.3.0-rc.2`).

Verified in the real DSH Web UI on Windows 11 + Microsoft Edge: switching an existing session in place, auto-follow across main sessions, manual close and header reopen, the follow toggle, creating a blank side session, light/dark themes, the English UI, and Plugins list/detail rendering. An isolated clean profile under a temporary `DSH_HOME` was tested with `dsh plugin add/remove`: `dump-config` listed `dsh-seatmate` after install and was identical to the pre-install dump after removal. Narrow/mobile widths, Host restart, browser console capture and authenticated multi-peer/non-owner behavior are listed under Known limitations.

### One-line install from GitHub (recommended)

With the DSH CLI installed, run this in PowerShell or Git Bash:

```powershell
dsh plugin --profile web add github:ZavionWang/dsh-seatmate#v0.2.0
```

This installs `dsh-seatmate@0.2.0` into the `web` profile. The package is plain JavaScript with zero dependencies and no install scripts, so no build approval is needed. Restart DSH Web and reload the page, then open any regular conversation: the `Seatmate` pill appears in its header. To pin the exact commit instead of the tag, replace `#v0.2.0` with `#2df3c70e1d832cd7c0bb739842db1418dd74f12e`.

- **Local folder / unpacked release (until an npm release exists):** open DSH → **Plugins** → **Add plugin** → choose the unpacked `dsh-seatmate` package folder (the one containing `package.json`) → enable it if needed → reload or open a new session.
- **From npm (after publication):** install `dsh-seatmate` into your DSH Web profile with the official DSH plugin flow, then enable it on the Plugins page.

After enabling, open any regular conversation; the `Seatmate` pill appears in its header.

## First run

![Seatmate quick start: click the header entry, choose an existing session or the new blank option in the picker, then switch main sessions while the same pinned session stays on the right](docs/illustrations/quick-start.svg)

*1 — click `Seatmate` in any regular conversation header; 2 — choose an existing session in the picker at the top of the right sidebar, or choose `＋ New blank side session`; 3 — switch to another main session and the same pinned session stays on the right.*

1. Click `Seatmate` in any conversation header. If nothing is pinned yet, a regular blank DSH session is created and pinned (it also appears in the left session list).
2. Send messages in the right-sidebar composer; it is an ordinary DSH session.
3. To pin an existing session instead, choose it in the picker. To start over, choose `＋ New blank side session`.
4. Switch to another main session — Seatmate reappears on the right with the same pinned session.

## Compatibility

| Item | Verified / declared |
|---|---|
| DSH | `engines.dsh: ^0.3.0-rc.2`. Main paths above verified on DSH Web `0.3.0-rc.2` |
| Client | DSH Web; requires the conversation, right-sidebar, resources and conversation-ui capabilities provided by base DSH Web |
| OS / browser | Windows 11 + Microsoft Edge verified; other OSes/browsers and DSH Desktop not verified |
| Node.js | No separate Node dependency in the plugin; it runs inside DSH and does not declare a Node range |
| Other plugins | Coexists with official sidechat and other right-sidebar tabs; does not require them or read their state |

## Permissions, data and cost (please read)

- **The plugin itself does not read or write workspace files and makes no external network requests.** It registers one local Host route on the authenticated `connection.fetch` channel: `POST /api/dsh-seatmate/companion/create`. Connection Fetch routes are owner-only by default (non-owner peers are refused by the shared handler).
- **Creating a blank side session** uses DSH's own `ctx.agents.create` with your current DSH default model. It inherits the current main session's `cwd` only when that main is still live; otherwise the new session is created without a cwd. The plugin adds no separate sandbox: it is a regular DSH session and may use DSH's default tools; what it can read or write depends on your model and DSH permissions.
- **Model requests / cost** — every message in the pinned session is a DSH conversation turn sent to the model provider configured in DSH and consumes your quota/credits. The plugin adds no separate model endpoint or credentials.
- **Data kept locally** — conversation history is stored by DSH in its own session store. The plugin stores only browser `localStorage` key `dsh-seatmate:companion:v1`: the pinned session id, the follow flag, and the list of main-session ids where you manually closed Seatmate. It stores no message content.
- **Disabling / removing the plugin** removes the header entry and sidebar tab only; sessions previously created or pinned remain in DSH. Browser `localStorage` state is not cleared automatically.

## Known limitations

- The pinned target must be a **regular DSH session**. Subagent, side, external and other non-regular sessions are not offered in the picker. There is one global pinned session at a time, not one per main session.
- **Do not pin the active main session itself expecting two live composers.** DSH keeps one input shell and editor per Session, so mounting the same session in both regions makes the two editors fight over one root (text can appear only on the surface and input/sending becomes intermittent). Seatmate detects that case, shows an explanatory card instead of a second composer, and asks you to type on the left or pick another seatmate; pinning a **different** session restores the right-hand composer normally.
- Seatmate creates ordinary root sessions, so they appear in the left session list and receive an automatic DSH title; an untitled blank session is shown as “New seatmate” (`新同桌`).
- If the pinned session is confirmed absent from the list after a short wait, clicking the header again creates a new blank session. If it is listed but cannot be retained (or the list is still loading), Seatmate shows a visible error bar; pick another session or retry, and old references are released.
- There is no separate settings page yet: the follow switch lives in Seatmate's top bar; other behavior uses fixed defaults stored in localStorage. No plugin `Config` schema is exposed yet.
- Only Chinese and English UI strings are included.
- **Not yet verified**: recovery after a DSH Host process restart; browser console capture; multiple authenticated peers/non-owner permissions; narrow/mobile widths (at roughly 384 CSS px via page zoom, the DSH Web shell itself overflowed horizontally, so phone-width support is not claimed); DSH Desktop and other browsers.

## Development / tests

- Zero dependencies, zero build, zero install scripts. `index.js` is the Host half; `client.js` is the browser module (`window.__ModuleLoader__.load`); `cordis.patch.yml` registers the plugin row `dsh-seatmate`. The package name is `dsh-seatmate`; the product display name is `Seatmate`.
- Tests live in the development archive's `tests/`: Node's built-in runner loads the real client/host files against fake DSH services. Coverage includes the follow state machine, picker/in-place switching, same-session composer guard, legacy storage and tab migration, the Host create route, agent guidance/skill registration, manifest static checks and the bilingual README links — 18 tests in total. See `CHANGELOG.md` for release notes.
- Icon and preview artwork are original and text-free; see `THIRD_PARTY_NOTICES.md` for credits and licenses.

## License

[MIT](LICENSE) © 2026 ZavionWang.

## Listing authorization

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display plugin information on that site.
