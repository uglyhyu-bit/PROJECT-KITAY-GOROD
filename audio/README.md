# Human voice recordings

The game now uses prerecorded audio files only. Browser speech synthesis is intentionally disabled.

Add licensed human recordings as MP3 files using these exact paths:

- `audio/nastya/start.mp3`, `first.mp3`, `crowd.mp3`, `people.mp3`, `often.mp3`, `danya.mp3`, `meet.mp3`, `bye.mp3`
- `audio/lera/start.mp3`, `new.mp3`, `nastya.mp3`, `event.mp3`, `people.mp3`, `bye.mp3`
- `audio/danya/start.mp3`, `nastya.mp3`, `alone.mp3`, `music.mp3`, `often.mp3`, `bye.mp3`

Each file must contain the matching character's complete Russian dialogue line for that dialogue node. Use original actor recordings or audio whose license explicitly permits redistribution in a game. Keep a small `CREDITS.md` in this folder with the source, creator, license, and link for every third-party recording.

Do not use Common Voice recordings to imitate or clone a speaker. Missing files are silently skipped; the game does not fall back to robotic system TTS.
