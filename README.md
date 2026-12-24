# Red pen

A free skill for Claude Code, Codex, OpenCode and other coding agents. Give your agent a page. It marks the page like a teacher, fixes it, and makes the before and after video.

![A page with 26 red marks next to the fixed page with none](docs/before-after.jpg)

It opens the real page in Chrome and circles what nobody checked: invented user counts, five star reviews from nobody, text too faint to read, six copies of the same card. Then it fixes the code and looks again.

## Install

You need [uv](https://docs.astral.sh/uv/), Google Chrome and ffmpeg. On a Mac: `brew install uv ffmpeg`.

```bash
npx skills add im-khang/red-pen
```

Or copy this folder to the skills folder of your agent: `~/.claude/skills/red-pen` for Claude Code, `~/.agents/skills/red-pen` for Codex and others. Then ask:

> use red pen on http://localhost:3000

Without an agent: `uv run --script scripts/redpen.py look https://your-page.com job` and then `draw job`.

## Example

`examples/tally/before.html` came from one prompt to MiMo v2.6 Flash in OpenCode: "Make a modern landing page for a habit tracker app called Tally." The app does not exist, yet the page claims 42,000 users, a 4.9 rating and press coverage. `after.html` is the fixed page. It uses only facts from the first one.

## Limits

- It measures what is on the page. Whether a claim is true is your answer to give.
- Text on top of images and gradients is not checked for contrast.
- One screen width (1280 px) per run. Pages longer than 9,000 px are cut.
- Most checks are taste with a reason, not a standard. Contrast follows WCAG AA.
- Tested on macOS. Linux and Windows are not tested.

## Credits

Code: MIT. Font: Caveat (OFL). Browser control: Playwright (Apache 2.0).
