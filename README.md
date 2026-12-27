# RUNO Pool (পুল)

Eight-ball pool on the RUNO table, with the RUNO characters. 2 players, or 4 in two pairs.
Against bots on this device, or online in rooms (Cloudflare Worker + Durable Object). Every shot is simulated by the rules engine,
so the server decides it and every device replays the same frames.

- Break, then the first ball potted picks your group: solids (1-7) or stripes (9-15). Pot your own to shoot again.
- Fouls: cue ball potted, no ball hit, or the other group's ball hit first. The turn passes.
- Clear your group, then pot the 8. The 8 too early, or a foul on it, loses.
- Aim by touching the table or moving the mouse (arrow keys too), then pick a power.
- Classic: 15 balls. Quick: 9 balls.

Play: https://001rafsan.github.io/runo-pool/

```
npm install
npm run dev
npm test
npm run deploy
```

## Pictures and lettering

The room and the table top (`public/home`) are made from CC0 panoramas and surfaces of [Poly Haven](https://polyhaven.com).
The title lettering (`public/fonts/title.woff2`) is under the SIL Open Font License, see `public/fonts/title-LICENSE.txt`.
