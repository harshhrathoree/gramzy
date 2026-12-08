# Gramzy design

**Approved visual direction — Premium tactile board game.** Use DM Serif Text 400 for the compact Gramzy wordmark, tile glyphs, and score. Use Instrument Sans 500 and 700 for controls, labels, and the countdown.

| Token | Value |
| --- | --- |
| Page and arena background | `#F8F2E5` |
| Primary text, controls, and focus | `#173D32` |
| Empty slot | `#FFF9EC` |
| Slot border | `#D5CBAF` |
| Letter tile | `#E8BE79` |
| Tile edge | `#755633` |
| Score surface | `#FFF9EC` |
| Secondary text | `#496055` |
| Dividers | `#D5CBAF` |
| Urgent timer | `#8E471D` |

Use 6 px tile corners, a dark bottom edge, and a recessed warm-ivory slot with a fine sand border for each tile. Set the personal score in forest green on a light ivory surface. On desktop, center the board within a 680 px boundary without side rails and keep the rack directly beneath the score. The upper-right notification uses a warm ivory fill and a forest-green edge. Use a clearly visible forest-green arc on the matchmaking spinner.

The gameplay arrangement follows the written brief. The supplied homepage reference informed the vertical demo, headline, and action flow.

## Gameplay screen

| Region | Required elements |
| --- | --- |
| Top | Gramzy wordmark, Sound, countdown, and a subtle time rail, with reserved space at the upper right for the temporary rival notification |
| Middle | Prominent personal score and word count, with breathing room around the display |
| Bottom | ENTER WORD above six construction slots and six interactive rack tiles. Both rows stay near the bottom. |
| Controls | Shuffle on the left and Clear on the right above ENTER WORD |

The screen should feel like a native full-screen mobile game. Check that the rack and controls fit narrow screens, respect device safe areas, and remain reachable on short viewports. Use tactile tiles, intentional typography, strong composition, and a restrained palette. Avoid generic SaaS styling, gradients, glassmorphism, decorative badges, excessive rounding, and filler copy.

Animate a selected tile into its construction slot while preserving its original rack position with a placeholder. Preserve individual tile identity when letters repeat. Reserve space for feedback and use stable dimensions for changing values so notifications, score updates, and validation messages cannot move gameplay controls.

Place the mobile rack 28–38 px above the bottom safe area. Keep tap targets fixed at their destination while tile faces move. On submission, return the tiles immediately and let the player start a new draft while the server checks the word. Rejected words stay cleared and show a brief floating message above the rack controls.

Use a soft three-note acceptance cue and distinct restrained tones for tile actions, rejection, duplicate words, the countdown, start, and expiry. Keep the mute toggle reachable and save the preference locally. Support visible focus, descriptive control labels, and reduced motion. Keyboard controls are A–Z to select, Enter to submit, Backspace to remove the last letter, Escape to clear, and [ to shuffle. Keep critical feedback available visually when sound is muted. Rival notifications follow the uniform treatment defined in [PRODUCT.md](PRODUCT.md).

In the final ten seconds, use warm brown timer digits and time rail for urgency. Hold the arena briefly at expiry. The competitive reveal introduces the paired score areas, scores, word counts, then the outcome. Keep the reveal under two seconds and remove staged motion when reduced motion is requested. Keep replay and lobby controls visible and place the detailed word breakdown in a disclosure.

Verify important gameplay layouts with browser screenshots during the frontend milestones.

The public homepage centers a six-letter animation above its headline and match action. The tiles move from the rack into STREAM and reveal 1,400 points. The sequence plays once and supports replay. Reduced motion presents a completed word and score. The ivory background carries through the lobby, arena, and results. Keep the homepage guide compact and centered. Reduced motion also keeps the search indicator static.
