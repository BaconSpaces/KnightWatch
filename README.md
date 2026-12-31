# KnightWatch

A local Windows game companion for chess, American checkers, Tic-tac-toe, Knight Circuit, Orbit Shift, Echo Forge, Knight, Oh My Pigeons!, Beacon Siege, Mirror Run, and Rune Circuit. Play against computer opponents, ask for suggestions, and use microphone commands.

## Requirements

- Windows with Node.js 20.12 or newer
- Python 3.11 or 3.12 for optional local microphone transcription
- Windows desktop speech voices for spoken replies
- Optional Ollama with `llama3.1:8b` for open-ended chat

## Start

Clone the repository, open PowerShell in the project folder, and run:

```powershell
.\setup-voice.ps1
```

The setup downloads faster-whisper dependencies and its base model. Skip this step if you only want the games and typed commands. Then double-click **Start KnightWatch.cmd**, or run `npm start`. Open http://127.0.0.1:8877/ and keep the console open.

KnightWatch uses Video.js for playback and Windows desktop speech for synthesis. It selects Microsoft Sam if installed, otherwise Microsoft David. Windows may not include Sam. Audio and model caches remain local.

## Games

Select a game from the dropdown. Use **Find move** for a suggestion and **Play suggestion** to play it where available. **Undo turn** and **New game** reset play. Knight Circuit awards points for unused squares and beacons. Orbit Shift rotates the outside ring after each placement. Echo Forge forbids taking the same number of stones on consecutive turns.

Chess supports FEN import, position editing, local self-play training and weight import/export. Roulette risk mode is an approximation. The Chess Roulette control requires manual corner calibration and confirmation before sending a move. Use against a bot or with the other player's agreement and follow the site's rules.

## Playing against KnightWatch

Select a game and make your move. KnightWatch responds as your opponent. In chess you play White and KnightWatch plays Black. The opponent can be disabled for manual practice. Undo in chess takes back your turn and the computer's reply.

Knight is a two-player race with four knights per side, exact finishes, captures, and portal squares. Oh My Pigeons! is a two-player digital adaptation with a shared flock, cards, blocking, and simulated die flicks. Beacon Siege, Mirror Run, and Rune Circuit are original game designs.

Choose Chess, American checkers, Tic-tac-toe, Knight Circuit, Orbit Shift, Echo Forge, Knight, Oh My Pigeons!, Beacon Siege, Mirror Run, or Rune Circuit from the game menu. Click a legal move or action. KnightWatch takes its turn automatically. Use New game or New board to restart and Undo to take back a turn.

### Playing with voice

Select **Start talking**, allow microphone access, then select **Stop and transcribe**. Say or type a move and select **Send message**. **Speak text** also runs recognized game commands. Examples include

- Chess or checkers: “move e2 to e4” for chess, or “move b2 to c3” for checkers. Include every landing square for a checkers jump.
- Tic-tac-toe or Orbit Shift: “square 5”.
- Knight Circuit: “move c3”.
- Echo Forge: “take 2 from pile 1”.
- Knight: “roll die” or “move knight 1”.
- Oh My Pigeons!: “take 3 from flock”, “allow card”, or “play block”.
- Beacon Siege or Rune Circuit: “square 5”.
- Mirror Run: “step to 7” or “dash to 7”.

Say “play chess” or “play Knight” to select a game. “Find move”, “play move”, and “undo” also work with the selected game. Spoken replies can be enabled above the game menu.

The game titles and rules for Knight and Oh My Pigeons! refer to their respective source games. The digital adaptations use original interface elements. Third-party rights remain with their owners.

## Voice and chat

Select **Start talking**, allow microphone access, then **Stop and transcribe**. Recording stops after 20 seconds. Enable spoken replies to hear responses. Commands include `find move`, `play move`, and `undo`. For chat, install Ollama and run `ollama pull llama3.1:8b`.

Logs are written to `logs/voice.log` and may contain transcripts. They are excluded from Git. Models, virtual environments, recordings, and credentials are also excluded.

## Tests

Run `npm test` for chess tests and `node test-games.js` for the additional game engines. Run `node test-table-games.mjs` for the table games.

## Third-party licenses

The bundled chess.js library is BSD-2-Clause. See `chess-js-LICENSE`. Video.js is Apache-2.0. See `videojs-LICENSE.txt`.

