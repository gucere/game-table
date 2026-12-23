# Game Table (Oyun Masası)

Free, open-source classic games that run entirely in the browser.

**Play:** https://gucere.github.io/game-table/

> **Not for profit.** This is a just-for-fun project: no ads, no payments, no tracking, and accounts are optional. Anyone is welcome to play it, share it, fork it and use the code.
>
> **Vibe-coded.** The whole thing was built by chatting with an AI coding assistant (Claude) rather than written line by line by hand. It's tested, but expect the odd rough edge, and bug reports or fixes are welcome.
>
> *Kâr amacı yok, eğlence için yapıldı; herkes oynayabilir, paylaşabilir, kodu kullanabilir. Proje bir yapay zekâ asistanıyla (Claude) sohbet ederek "vibe-code" edildi.*

- **Solo:** play against bots (easy / normal / hard).
- **Same device:** pass the phone or laptop around. Games with secrets hide the screen between turns.
- **Online:** one player hosts a room and friends join with a 6-character code. Browsers connect directly to each other (WebRTC), so there's no game server to run or pay for.
- **Room chat:** online rooms have a chat with quick reactions and an emoji picker, in the lobby and during games. You can also send pictures (shown in the chat) and other files up to 8 MB; they go only to the people in the room and aren't stored anywhere.
- **Invite by QR code:** the lobby shows a QR code of the invite link, so people around the table can scan it to join.
- **Public rooms:** three open chat and call rooms on the home page (General chat, Looking for players, English chat). Before the first visit you confirm you are 18 or older and accept the room rules. No pictures or files there; anyone can Hide a person (their messages, video and voice, on their own device) or vote to remove them. With no server, a public room is hosted by whoever is in it; when that person leaves, someone else takes over automatically (the messages so far are lost). Private rooms, with a code, work as before.
- **Calls:** anyone in a room can join the call with their microphone (or just listen), turn on their camera, or share their screen. It all goes browser to browser and nothing is recorded. Everyone has a mute button.
- **Emoji reactions:** tap 👍 😂 😮 👏 and friends during a game, and they float up over the table for everyone.
- **Spectators:** people who join after a game has started (or when the room is full) watch instead. In games with hidden cards, a spectator picks whose shoulder to watch over and sees only that player's view. They can take a seat in the next game.
- **Rejoin after a refresh:** if your page reloads or your connection drops, you get your seat back automatically (or with one tap). If the host's page reloads, the host can reopen the room with the game still in progress, and everyone reconnects.
- **Vote to remove:** anyone in an online room can start a vote to remove a disruptive player. It passes when more than half of the other people agree; a bot takes the seat and that device can't rejoin the room. The host can't be voted out (the room runs in their browser).
- **Two languages:** English and Türkçe (switch at the top right; Turkish browsers start in Turkish). Every game shows its international name too, e.g. "Kızma Birader · Ludo". Adding a language is one dictionary file in `src/i18n`.
- **Profiles (optional):** play as a guest like before, or make a profile on your device with a name and one of 30 ready-made avatars, or your own picture. Your picture is shrunk, kept on your device, and shown only to friends in private rooms; public rooms always show the avatar. Several people can keep their own profile on a shared device.
- **Stats and achievements:** games played and won per game, win streaks and 21 achievements, kept on your device for each profile. A backup code copies them to another device.
- **Leaderboards:** Martı, Şehir Koşusu, Uzay Savunması, Tuğla Kırma, Yılan, Taş Yağmuru and Birleştir have public leaderboards (top 10 plus your own place), with separate boards for difficulty options. Anyone can look; signed-in players add their score after a game (or tick "always add my best"). One entry per player, their best. Scores come from each player's browser, so they're for fun, not proof.
- **Friends and messages:** signed-in players get a friend code. Add friends with it, accept requests, and send each other messages (they arrive live, with a sound and a badge). Room lobbies get an "Invite a friend" button that sends the room link. Remove or block anyone; that deletes your messages with them.
- **Home page layouts:** Rows (sideways rows per section, the default), Grid, List (one compact line per game) or Tiles (big icons). Pick one at the top of the home page or in Customize; it's saved with your profile and, when signed in, follows you to every device.
- **Finding games:** ✨ New badges on games added in the last two weeks, a length tag on every game (under 10 min, 10–30 min, 30+ min), search by English or Turkish name (Turkish letters optional: "kizma" finds Kızma Birader), filter by number of players, length, new, and by how you want to play (against bots, on one device, online), and 🎲 Surprise me picks one of the games shown. Tap ♡ to like a game: liked games get their own row at the top, a filter, and come first when choosing a game in a room or for game night. A "Recently played" row shows what you played last. Likes are saved with your profile and account. Sort by **Most liked** to rank games by everyone's likes (signed-in players' likes are counted; each person once per game).
- **Accounts (optional):** sign in with Google or an email and password, and your profile, picture, stats and achievements follow you to every device. Devices are merged automatically. "Delete my account" on the profile page erases everything. See the privacy note on the site (`#/privacy`).
- **Hints and Teach me:** 💡 asks the computer for a move (in words for chess, draughts, Go, Reversi, Gomoku, Four in a Row, XOX, Mangala, Bridge and Kelime Ustası), and "Play it for me" makes it. 🎓 Teach me adds tips about the position in front of you (atari in Go, a hanging piece in chess, your points in a bridge auction…). Both work on one device or against bots, not against friends online.
- **Turn timers and rematch votes:** the host can give every turn 15 seconds to 2 minutes; when time runs out, the computer makes a simple move for that player. After a game online, anyone can ask for a rematch and it starts when most of the table agrees.
- **Game night:** pick a few games that fit your table and play them in a row with one scoreboard (3 points a win, 1 a draw). Works on one device and online.
- **Sounds and vibration:** small sound effects made in the browser (no sound files) for moves, your turn, wins, chat and achievements, and a buzz on phones. Volume and both switches are in Customize.
- **Colorblind-friendly colors:** one switch in Customize gives player colors that stay apart for the common kinds of color blindness and turns word-game marks blue and orange.
- **Customizable:** 53 table backgrounds (classics, creative and around the world), 6 lettering styles (all from fonts already on your device), 7 player color sets, 14 card backs, two- or four-color card faces, 8 Okey tile styles, 8 chess and dama boards, 7 maze looks and 6 jigsaw tables, from the Customize page or the 🎨 button during a game (it shows the ones that matter for that game). The host can also change the rules mid-game; they apply from the next round.

## Games

| Game | Players | Bots | Notes |
|---|---|---|---|
| Batak | 4 | ✅ | Auction Batak: bid ≥5, highest bidder picks trump |
| Eşli Batak | 4 | ✅ | Partners Batak: partners sit opposite and play the contract together (bid ≥7) |
| Balayı Batağı | 2 | ✅ | Drafting phase, then Batak with 13 tricks (bid ≥7) |
| 3-5-8 | 3 | ✅ | Fixed targets 8/5/3; dealer picks trump, swaps 4 cards with the middle |
| 3'lü Gömmeli | 3 | ✅ | 16 cards each; bid winner takes the 4 middle cards and buries 4 |
| King | 4 | ✅ | 20 hands (or a quick 8): six penalty games and koz; everyone calls 3 penalties + 2 koz |
| Pis Yedili | 2–8 | ✅ | The traditional Turkish shedding game: match suit or rank; 7 = draw two (stacks), 8 = skip, 10 = reverse, jack = pick the suit. One round or rounds to 101 |
| Papaz Kaçtı | 2–8 | ✅ | One king is left without a partner; draw blind, pair up, don't be left holding the papaz. The holder can see which card you reach for |
| Pişti | 2–4 | ✅ | Play to one deal, 51, 101 or 151; 4 players can play as partners |
| 51 | 2–4 | ✅ | Card rummy on the 101 Okey engine: two decks + two wild jokers, open with 51 points or 5 pairs |
| Okey | 4 | ✅ | Tally scoring (start at 6/10/20 points); optional çanak (pot) |
| Konken | 2–4 | ✅ | Okey with two card decks and wild jokers; players who don't finish write down their leftover cards |
| Kelime Ustası | 2–4 | ✅ | Original crossword tile game (TR/EN) with its own bonus-square layout, letter counts and values; blanks, swaps, a 50-point bonus for using all seven tiles. Bots search every legal move (Appel–Jacobson). Words are checked against Turkish Wiktionary headwords ([atmanat/random-wordlist-tr](https://github.com/atmanat/random-wordlist-tr), Apache-2.0; dictionary forms only) and the public-domain ENABLE list, loaded only when the game opens |
| 101 Okey | 4 | ✅ | Open with 101 points or 5 pairs; penalties and doubling |
| Eşli 101 | 4 | ✅ | 101 Okey in partnerships: team totals, lowest wins |
| Backgammon (Tavla) | 2 | ✅ | Single game or match to 3/5; mars = 2 points |
| Kızma Birader | 2–4 | ✅ | The cross-shaped race game: roll a 6 to come out, capture by landing on others |
| Gul Bara | 2 | ✅ | Tavla variant: both race the same way round, a single checker holds a point, doubles cascade from turn 4 |
| Mahbusa | 2 | ✅ | Tavla variant: all checkers start on one point; no hitting, a lone checker gets trapped |
| Fetih | 2–6 | ✅ | Original territory game on a new random hex map each time: villages, castles, armies + dice |
| Mangala · Reversi · Gomoku · Dokuz Taş | 2 | ✅ | Turkish mancala, flip-the-discs, five in a row, nine men's morris |
| Yılan Merdiven · Kutu Kapmaca | 1–6 · 2–4 | ✅ | Snakes & ladders on our own board; dots & boxes |
| Go | 2 | ✅ | 9×9, 13×13 or 19×19; captures, ko, area scoring with komi. The bot plays thousands of quick random games to pick its move |
| Satranç | 2 | ✅ | Full chess rules (castling, en passant, promotion, all draw rules); bot searches 1–3 moves deep |
| Dama | 2 | ✅ | Turkish draughts: orthogonal moves, compulsory maximum capture, flying damas |
| Amiral Battı | 2 | ✅ | Classic sea battle; optional extra shot on a hit |
| Durak | 2–6 | ✅ | 36 cards. Two choices: who may attack (the attacker and the side attacker, i.e. the player past the defender, or everyone but the defender) and whether the defender may pass the attack on with a same-rank card. The default (two attackers, passing on) is how our friends play; everyone + no passing is classic throw-in |
| Texas Hold'em · Five-Card Draw | 2–9 · 2–6 | ✅ | Play chips only: no-limit betting, blinds that rise, side pots |
| Hearts · Spades | 4 | ✅ | Hearts with passing and shooting the moon; Spades in partnerships with nil and bags |
| Briç (Bridge) | 4 | ✅ | Partnership bridge: auction with doubles and redoubles, declarer plays dummy, duplicate scoring over 1–16 boards |
| Kemps | 4 | ✅ | Online only: swap cards to collect four of a kind; each team gets a secret signal emoji to tell their partner, and the other team tries to spot it |
| Trash | 4 | ✅ | One card a turn onto the pile, 2 resets, 8 copies, 10 trashes the pile; face-up and face-down cards for the end game; wins counted round after round |
| As’tan On’a (Garbage) | 2–6 | ✅ | Turn over ten face-down cards in order from Ace to Ten; jacks (or kings) are wild |
| Dost Kazığı | 2–4 | ✅ | Traditional Turkish card game: match ranks and pass the penalty piles to your friends |
| Bluff | 2–8 | ✅ | Claim a rank, call "Bluff!" |
| Vampir Köylü | 4–12 | ✅ | Hidden roles with night actions and day votes. 14 roles: Villager, Vampire, Doctor, Seer, Witch, Hunter, Bodyguard, Elder, Sibling, Noble, Cursed, Traitor, Jester (wins and ends the game if voted out) and Killer. The host sets how many of each, or uses the suggestion for the group size |
| Two Truths and a Lie | 3–12 | – | Write two truths and a lie; spot the lie for a point, fool others for points |
| Kim Daha Çok? | 3–12 | ✅ | "Who's most likely to…?" Secret votes, crowns and points for reading the room (TR/EN prompts) |
| Casus Kim? | 3–12 | – | Online only: everyone knows the secret place except the spy. Questions, accusations, a final vote; our own list of 30 places |
| Gizli Görev | 4–12 | – | Two teams, 25 words: leaders give one-word clues, teammates find their words and avoid the bomb. Our own TR/EN word lists |
| Kelimeyi Anlat | 4–12 | – | Teams describe words against the clock without saying the forbidden ones; our own TR/EN cards |
| Bilgi Yarışı | 1–12 | ✅ | Trivia race: everyone answers at once, faster right answers score more. Built-in TR/EN questions, your own question pack (saved in the browser, shareable as a link), or “Everyone writes some”, where players write questions for each other |
| Hafıza | 1–6 | ✅ | Memory pairs: animals, food or things, 16–36 cards; bots remember more on harder levels |
| Kelime Zinciri | 1–8 | ✅ | Word chain (TR/EN): each word starts with the last letter of the one before (after a final ğ, the letter before it). Timer and lives; uses the Kelime Ustası word lists |
| Beş Harf | 1–8 | ✅ | Original five-letter word game (TR/EN): six guesses, colored hints, word of the day, or race friends on the same word. Guesses are checked against Turkish Wiktionary headwords ([atmanat/random-wordlist-tr](https://github.com/atmanat/random-wordlist-tr), Apache-2.0) and the public-domain ENABLE list |
| Tombala | 1–12 | ✅ | Turkish bingo: numbers drawn automatically; first to press wins each çinko and the tombala |
| İsim Şehir Hayvan | 2–10 | – | Online only; STOP gives everyone 5 seconds; players vote down bad answers |
| Adam Asmaca | 1–8 | ✅ | Hangman; the computer picks the word, or players take turns |
| Draw & Guess | 2–8 | – | Online only; Turkish and English word lists |
| Martı | 1–8 | ✅ | Original one-tap flyer; friends race on the same course. Fly as a seagull, pigeon, stork, parrot, crow, canary, or Hazerfen Ahmet Çelebi (launching from Galata Tower) |
| Hava Hokeyi | 1–2 | ✅ | Air hockey on one screen: two players with a finger each (multi-touch), or against a bot. One device only |
| Generala · Sayı Bulmaca | 1–6 · 1–2 | ✅ | Five-dice game; bulls & cows code-cracking |
| XOX · Four in a Row · Rock Paper Scissors · Coin Flip | 1–2 | ✅ | |
| Süper XOX | 2 | ✅ | Nine tic-tac-toe boards in one: the square you play picks the board your opponent must play next. Monte Carlo bot, hints in words |
| Yalancı Zar | 2–6 | ✅ | Liar's dice: secret dice, rising bids, call “Liar!”; ones wild (optional), 3/5/6 dice each |
| Kulaktan Kulağa Çizim | 3–10 | – | Online only. Write a phrase, the next player draws it, the next guesses the drawing… every chain passes through everyone and is revealed step by step at the end |
| Solitaire · Sudoku · Mayın Tarlası (Minefield) | 1 | – | Klondike (draw 1/3, undo), generated sudokus with one solution, 3 sizes of minefield |
| Birleştir · Yılan · Kelime Avı | 1 | – | Sliding merge puzzle; snake with five looks (garden, retro phone screen, seagulls chasing simit, a train, neon); word search (TR/EN) |
| Zeka Küpü | 1 | – | The twisty puzzle cube in 3D, 2×2 to 7×7: drag stickers or use U D L R F B keys. "Solve it for me" on 2×2 and 3×3 (Kociemba's two-phase algorithm via [cubejs](https://github.com/ldez/cubejs), MIT). Ported from my own [cube solver](https://github.com/gucere/Rubik-s-Cube-Solver-s-) |
| Uzay Savunması | 1 | – | Original arcade shooter: marching drone waves that speed up, a hive boss every fifth wave, power-ups; works with touch, mouse or keys |
| Tuğla Kırma | 1 | – | Original brick-breaking arcade game: levels that speed up, tougher bricks, wide paddle / multi-ball / slow-ball power-ups |
| Şehir Koşusu | 1 | – | Original three-lane running game that keeps speeding up: jump, slide and change lanes past carts, banners and trams; nineteen places on Earth (Istanbul, Boston, Munich, Tübingen, Italy, Spain, Barcelona, Paris, London, Amsterdam, Tokyo, New York, Cappadocia, Brazil, England, Japan, China, Chinese New Year, Castle Town), each also at night with lit windows, street lamps and headlights, plus four in space (Moon Base, Mars, Ice Moon, Space Station) with moon dust and shooting stars; twenty-eight runners to pick from, including a pirate, a knight, a viking, a wizard, a ninja, a samurai, a firefighter, a superhero, a queen, a rocker, a cowboy, a ghost, a little dino, a penguin, a fox, a bee, a panda, two aliens and an astronaut, twenty-five of them unlocked by collecting treats; play with tools (balloons that lift you up, spring shoes for running on roofs, magnet, shield, ×2) or just run, each with its own leaderboard |
| Taş Yağmuru | 1 | – | Original falling-tile game: steer pairs of Okey tiles, clear sets and runs, chain reactions |
| Nonogram · Kakuro · Taş Eşle | 1 | – | Generated puzzles: nonograms solvable by logic alone, kakuros checked for a unique answer, tile matching with Okey tiles (every deal can be cleared) |
| Yapboz (Jigsaw) | 1 | – | City Run street scenes, by day or night, cut into 12 to 96 knobbed pieces that click into place |
| Labirent (Maze) | 1 | – | A new maze every game, four sizes, glide-to-the-next-turn controls, a hint, and a Lights out mode |
| Hazine Kancası (Treasure Hook) | 1 | – | An otter in a mine cart swings a hook over a cave: drop it to grab gold, gems, fossils, geodes, chests and scurrying gold beetles, smash unwanted rocks with a pickaxe, reach the goal before the minute is up, and pick a boost on the way to the next, deeper level. Ten cave depths that repeat ever deeper, each with its own look and treasures: fossil eggs in red clay, amethyst, a gold rush every fifth level, gems frozen in ice and cave pearls, glowing mushrooms and crystal snails, old jars and a lost crown in ruins, meteorites in the lava, and a crystal heart full of gems. Hourglasses add 10 seconds, treasure maps show what is inside every geode and chest, and the end screen sums up your haul; with a leaderboard |

**Tools:** 💬 **Sohbet Odası** (Chat & call room): a private room with no game, just chat, pictures and files, voice, camera and screen sharing; the host can still start any game from it. 📊 **Poll**: ask a question with up to 8 answers in any online room (💬 → 📊), or open a poll room from the home page. Everyone votes from their own phone and sees results live; one answer or several, names shown or anonymous. Nothing is stored: polls end with the room. 🎲 **Dice and coin**: roll 1–10 dice with 4, 6, 8, 10, 12, 20 or 100 sides (fair, from the browser's crypto random source), or flip a coin. 🔐 **Secret messages**: encrypt and decrypt text. The password lock is real encryption (AES-256-GCM with a key stretched from the password, all in the browser); there are also fun codes: letter shift, keyword code, mirror letters (English or Turkish alphabet), Morse code with beeps, emoji code, binary and backwards. A hint says how hard your password is to guess, and on phones you can share the result straight to a chat app. Nothing you type leaves your device. 🎅 **Secret Santa** (Yılbaşı Çekilişi): list names and emails, press the button, and everyone finds out who they're buying a present for. Nobody draws themselves, and everyone is in one big circle. You can also name pairs who shouldn't draw each other (couples, siblings).

Only traditional or generic games are included. Trademarked games and names are left out on purpose.

**House rules.** Card-game rules vary a lot by region. The Batak variants follow the most common forms. Balayı Batağı and 3'lü Gömmeli had no written rules to check against, so treat them as a starting point. Each variant is a small config in `src/games/batak/index.tsx` (`minBid`, `mustBeat`, `mustTrump`, `trumpLead`, kitty rules), so changing them is a one-line edit. King uses common Turkish house rules: the caller leads, you must beat the trick in koz, and in penalty games you must throw a penalty card when you're out of the suit led, or when it can no longer win the trick. Pişti never starts with a jack face up, and only a pişti made by matching scores (a jack taking a single card is a normal take).

## Run it locally

```bash
npm install
npm run dev
```

Other scripts: `npm test` (rules + bot tests), `npm run build` (production build into `dist/`).

## Publish on GitHub Pages (free)

1. Push this folder to a GitHub repository (public repos get Pages for free).
2. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the site to `https://<you>.github.io/<repo>/`.

## Secret Santa emails

The site has no server, so by default the organizer sends the emails from their own email app. The page makes one ready-to-send email per person. The name each person drew is hidden in a private link inside their email, so the organizer doesn't see it (unless they open someone else's link).

To send every email automatically with one button, deploy the small Google Apps Script in `apps-script/secret-santa.gs` (free). The draw then happens on Google's side, so not even the organizer knows the pairs:

1. Use a Google account made just for this (emails are sent **from** that account's address). Go to [script.google.com](https://script.google.com) → **New project**, and paste in `apps-script/secret-santa.gs`.
2. **Deploy → New deployment** → type **Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Allow the email permission it asks for.
3. Copy the web app URL (`https://script.google.com/macros/s/…/exec`) into `SANTA_MAIL_URL` in `src/santa/config.ts` and push. The **Draw and email everyone** button appears.

Limits: 3–40 people per draw, names and messages can't contain links, at most 120 emails an hour across the whole site, and Google's own quota (about 100 emails a day for a free account).

## Accounts (Firebase, free)

Accounts use a free Firebase project (Spark plan, no card). Its settings are in `src/account/config.ts`; set `FIREBASE_CONFIG` to `null` to turn accounts off. The site loads Firebase only on the profile page or for someone who is signed in.

To set up your own:

1. [console.firebase.google.com](https://console.firebase.google.com): create a project (Google Analytics off). Stay on the free Spark plan.
2. **Security → Authentication → Get started → Sign-in method:** turn on **Google** and **Email/Password** (leave "Email link" off: the free plan only sends 5 of those a day).
3. **Authentication → Settings → Authorized domains:** add your site's domain (e.g. `gucere.github.io`).
4. **Databases & Storage → Firestore Database → Create database:** Standard edition, location `europe-west3` (Frankfurt), production mode.
5. **Firestore → Rules:** paste [`firebase/firestore.rules`](firebase/firestore.rules) and **Publish** (again whenever that file changes). Each player can only touch their own data; friends can read each other's name card and their shared messages, nothing else.
6. **Project Overview → Add app → Web:** copy the `firebaseConfig` values into `src/account/config.ts`. They are public by design; the rules protect the data.

Free limits are far above what a group of friends needs (about 50,000 database reads and 20,000 writes a day). If they're ever reached, syncing waits until the next day and the games keep working.

## How online play works

The host's browser runs the game rules. Each player's browser gets only what that player is allowed to see (their own hand, their own pick), so nobody can peek by opening dev tools. The one exception is the host, whose browser holds the full state. That's fine among friends.

To find each other, browsers use the free public [PeerJS](https://peerjs.com/) matchmaking server, which only passes a few small setup messages. After that, game traffic goes directly between players. Most home and mobile networks work. Some strict corporate or school networks block direct connections; a phone hotspot usually works around that.

## Adding a game

Each game lives in `src/games/<name>/` and exports a `GameDef` (see `src/engine/types.ts`):

- `setup`, `move`, `result`, `activePlayers`: pure rules functions
- `view(state, seat)`: what one player can see (hide other players' secrets here)
- `bot(view, seat, ctx)`: optional computer player, which only gets its own view
- `Board`: a React component that draws the view and calls `onMove`
- optional: `options` (difficulty, number of hands…), `timer`/`onTimer` for timed games, `onlineOnly`, `localOnly`

Register it in `src/games/index.ts`, in `SECTIONS` (`src/games/sections.ts`) for the home page, and in `src/games/meta.ts` (how long a game takes, and the day it was added for the ✨ New badge). Local play, online play, bots and the pass-the-device screen then work automatically. Shared helpers: `src/games/cards` (deck, card rendering) and `src/games/tiles` (Okey tiles, meld search, rack).

## License

MIT. See [LICENSE](LICENSE).
