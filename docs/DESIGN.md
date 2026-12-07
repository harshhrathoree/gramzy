# Gramzy design

**Approved visual direction — Premium tactile board game.** Use DM Serif Text 400 for the compact Gramzy wordmark, tile glyphs, and score. Use Instrument Sans 500 and 700 for controls, labels, and the countdown.

| Token | Value |
| --- | --- |
| Arena | `#173D32` |
| Empty slot | `#102C24` |
| Letter tile | `#E8BE79` |
| Tile edge | `#755633` |
| Score surface | `#F5EBD8` |
| Secondary text | `#C4D4BF` |
| Primary action and focus | `#FFE39C` |

Use 6 px tile corners, a dark bottom edge, and a recessed slot for each tile. Set the personal score in forest green on a centered ivory surface. On desktop, center the board within a 680 px boundary and keep the rack directly beneath the score. The quiet upper-right notification uses the slot color and a gold edge.

Use the planned screenshot in `docs/references/` as spatial inspiration. The directory was empty during repository inspection, so the approved arrangement below follows the written brief.

## Gameplay screen

| Region | Required elements |
| --- | --- |
| Top | Gramzy wordmark, Shuffle, Sound, countdown, and a subtle time rail, with reserved space at the upper right for the temporary rival notification |
| Middle | Prominent personal score and word count, with breathing room around the display |
| Bottom | ENTER WORD above six construction slots and six interactive rack tiles. Both rows stay near the bottom. |
| Controls | Accessible clear and sound controls within easy reach |

The screen should feel like a native full-screen mobile game. Check that the rack and controls fit narrow screens, respect device safe areas, and remain reachable on short viewports. Use tactile tiles, intentional typography, strong composition, and a restrained palette. Avoid generic SaaS styling, gradients, glassmorphism, decorative badges, excessive rounding, and filler copy.

Animate a selected tile into its construction slot while preserving its original rack position with a placeholder. Preserve individual tile identity when letters repeat. Reserve space for feedback and use stable dimensions for changing values so notifications, score updates, and validation messages cannot move gameplay controls.

Use a soft three-note acceptance cue and distinct restrained tones for tile actions, rejection, duplicate words, the countdown, start, and expiry. Keep the mute toggle reachable and save the preference locally. Support visible focus, descriptive control labels, and reduced motion. Keyboard controls are A–Z to select, Enter to submit, Backspace to remove the last letter, Escape to clear, and [ to shuffle. Keep critical feedback available visually when sound is muted. Solo practice has no rival activity. Competitive rival notifications follow the uniform treatment defined in [PRODUCT.md](PRODUCT.md).

In the final ten seconds, use gold timer digits and time rail for urgency. Hold the arena briefly at expiry before showing the personal score, word breakdown, and replay action.

Verify important gameplay layouts with browser screenshots during the frontend milestones.
