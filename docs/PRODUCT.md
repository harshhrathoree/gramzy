# Gramzy product requirements

- **Finalized brand name** — Gramzy
- **Finalized production domain** — https://gramzy.online (already owned)
- **Repository** — `gramzy`
- **Hosting platform** — Cloudflare
- **Tagline** — Six letters. Sixty seconds. One winner.

Gramzy is a mobile-first, real-time competitive anagrams game. Public matches pair two players. Private friend rooms support two to six players total.

## Match rules

- Both players receive the same six jumbled letters and have exactly 60 seconds to submit as many valid English words as possible.
- Words must use three to six letters from the rack. Each physical tile can be used only once per word. Repeated letters have independent tile identities.
- An accepted word can score only once per player per match.
- The player with the higher score wins. Equal scores produce a draw.

The [Gramzy English lexicon](DICTIONARY.md) defines eligible words.

The scoring table is configurable. Its initial values are:

| Word length | Points |
| --- | ---: |
| 3 | 100 |
| 4 | 400 |
| 5 | 800 |
| 6 | 1,400 |

## Matchmaking

Search for a human opponent for up to 22 seconds. If nobody is available by the deadline, automatically assign a computer opponent and clearly identify it to the player.

Guest matchmaking pairs the first two eligible arrivals. Each waiting guest keeps their original 22-second deadline. Hazel takes the open seat at expiry. The search shows an activity spinner and a cancel action. Guest and computer matches carry no competitive rating.

## Friend rooms

**Play with Friends** creates an unlisted room and a shareable invite link. Anyone with the link can join while the room has space and the round has not begun. Only the host can start, once at least two players are connected. There are no computer opponents in friend rooms.

Everyone gets the same rack and 60-second deadline. The result ranks players by score, with equal scores sharing a place. Rival stats and words are visible only in the final standings. Friend matches are unrated.

## Competitive suspense

During play, each player sees their own score and word count. Keep the rival's score, submitted words, word lengths, awarded points, word count, and relative position hidden. Whenever the rival submits a valid word, show the temporary upper-right message “Rival found a word!” Use identical visual and audio treatment for every rival notification, regardless of the submitted word.

Reveal both players’ complete match statistics after the match ends. Production must enforce the reveal boundary on the server and in every client-facing payload, including reconnects.

## Future features

- Google login and unique, case-insensitive public usernames.
- Global and weekly leaderboards, competitive ratings, and player profiles.
- Match history and human and computer match statistics.
- Rematches.

Only eligible human-versus-human matches affect competitive rankings. Match eligibility criteria and the rating formula require decisions in their respective milestones.
