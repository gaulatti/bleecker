# Changelog

Notable changes to `@gaulatti/bleecker`. Releases before this file was started are described by their release commits.

## Elevated tokens and type scale (published from 0.1.48; bleecker#550)

- Added status, rail and cue colours, control heights (including `dense`), focus ring, type scale, caps tracking and readout font tokens. See [docs/elevated-tokens.md](docs/elevated-tokens.md).
- Additive only: no token key was renamed, removed or retyped (`tests/unit/tokens.test.ts` pins them), and no component changes until it opts in.
- Before and after captures, light and dark (identical by design for existing screens): [docs/evidence/550](docs/evidence/550).

## Upgrading from 0.1.36 or 0.1.41 to 0.1.63

Met while bumping consumers on 2026-11-30:

- Confirmation dialogs are `role="alertdialog"`, and a closing layer is hidden from the accessibility tree. Tests that look for `role="dialog"` on a confirmation need `alertdialog`.
- `styles.base.css` imports its widget stylesheets by relative path. A consumer that inlines that file must inline those imports too.
