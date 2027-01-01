# Games Council

A scorekeeper for family game night. Log games, keep standings by season and for all time,
and track the dice live in Catan and Space Base against what fair dice would give.

Each year has a fall season (October and November), a winter season (December and the January
after it) and an off season (February to September), by New York time.

The standings can also rank by a rating: (points earned + 10) / (fair shares + 10) x 100. A game's
fair share is the points it gives out divided by everyone who played. 100 is average, and players are
ranked once they have played a third of the finished games.

This is a plain website with no build step. It holds no scores or names: those live in a
private Google Sheet, behind a passcode. Never commit the family link, the sheet's address,
the script's address, the passcode, names or scores.

When you change a script or the styles, change the number after `?v=` in `index.html` too, so that
phones don't mix old and new files. The player pictures in `icons.js` are original drawings; who has
which picture or color is saved in the sheet.

Ticket to Ride (North America map) has a redrawn board: tap a route to say who holds it, add each
player's tickets, and the scores, longest path and winner follow. `ride.js` holds the map as data and
the scoring, and `ride-view.js` draws it. The map is our own plain drawing, with no art from the game.

May I is scored by the round: a table with running totals, and each hand entered by tapping its cards or
typing a score. What each card is worth is set in the app under Rules and saved in the sheet, not here.
`tally.js` adds up and `tally-view.js` draws. A finished game keeps the card values it was finished with.

The scoreboard has a look for each season, drawn in `themes.js`: Thanksgiving for fall, Christmas for winter and the
4th of July for the off season. Everything stays still on phones that ask for less motion.

Games with dice can have a player order. Each roll then goes to the next player, and a turn is timed from one
player's roll to the next one's, without pauses. `turns.js` works it out and `turns-view.js` draws it.
Every other game can have a turn timer with a limit and a button that passes to the next player. Each pass is saved by
its number, so two phones passing at once count as one.

Every game can spin a roulette wheel for who goes first (`first.js`). The pick is random, with the same chance for everyone,
and is made before the wheel moves. It is saved with the game as `first`, and a player order then starts with that player.

Space Base rolls can have both dice (`pair.js`): a roll keeps its total, and the two dice beside it when they are known.
There is a chart for the totals and one for the single dice, and "rolled a three and a four" works by voice.

Voice rolls ("rolled eight" or "rolled an eight") are recognized on the phone, and no sound leaves it. After each one,
nothing else is counted for 15 seconds.
See `voice/NOTICE.txt` for the parts by others. The dog's barks in `bark.js` are public domain recordings, with their
source at the top of that file.
