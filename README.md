# Ember Sigil Tactics

![make.fun best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/syuaibcvk/ember-sigil-tactics/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/syuaibcvk/ember-sigil-tactics/reward.svg)

A complete original turn-based tactics game for the [make.fun](https://make.fun)
best-turn-based-tactics-game-20261213-1600 bounty.

Five heroes — Knight, Lancer, Archer, Mage and Cleric — cross Ember Ford and
storm the Warden's Pass. Every unit acts one at a time in initiative (speed)
order, shown in the turn-order bar. Move on blue tiles, strike red targets,
and always check the damage forecast (damage, hit %, crit, counterattack)
before you commit. Terrain decides fights: forests and forts defend, hills
extend archer range, rivers and mountains block, the Mage splashes, the
Lancer charges, and the Cleric heals. Enemy AI scores every tile and target,
secures kills, hunts your healer and uses cover. Two maps, a boss, win and
defeat screens — the map ends.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

- **Mouse** — click a blue tile to move, click a red target to attack,
  hover anything to inspect it and preview the forecast
- **Arrows / WASD + Enter** — keyboard cursor and confirm
- **Space** wait · **U** undo move · **T** enemy threat range
- **H** help · **M** mute · **R** restart map

## Layout

- `game/` — the game itself: static files, no build step, no network requests
- `game/src/` — one file per job: config (terrain/classes/maps), state
  (initiative turn order), pathfind (move/range/threat), combat (forecast,
  splash, counter), ai (enemy scoring), render (board and unit silhouettes),
  hud (turn order, forecast panel, log), input, audio, screenshot staging,
  and the main turn loop
- `screenshots/` — real renders of the game (cover battle, mage splash,
  enemy turn with threat range, victory)
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
