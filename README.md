# World Cup Match & Tournament Predictor

A static, client-side website that estimates **match outcome probabilities**
and **tournament championship odds** for international football, following
a "football prediction analyst" output format: prediction summary, key
reasons, risk factors, expected match dynamics, and (for tournaments) a
top-contenders forecast with alternative scenarios.

All output is expressed as **probabilities and confidence levels** — never
as guaranteed results.

## Running it

No build step or server required — open `index.html` in a browser, or serve
the folder with any static file server, e.g.:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Features

- **Match Predictor** — pick any two national teams, set the venue (neutral
  / Team A home / Team B home), and optionally adjust each team's "recent
  form / team news" (e.g. injuries, suspensions, hot streak). Produces a
  Win/Draw/Loss probability breakdown, confidence score, key reasons, risk
  factors, and a tactical breakdown of each side's strengths/weaknesses.
- **Tournament Predictor** — runs a Monte Carlo simulation (1,000–10,000
  trials) of a 32-team, single-elimination, World Cup-style bracket seeded
  from the dataset's top 32 rated teams. Reports the most likely champion,
  championship probabilities for the top 5 contenders, why the favorite
  leads, and alternative scenarios for the chasing pack.
- **Methodology tab** — explains the probability model and its limitations.

## How it works

- `js/teams.js` — illustrative dataset of national teams with an Elo-style
  `rating` plus `attack` / `defense` sub-ratings (0-100) and a short
  scouting `profile`.
- `js/predictor.js` — pure prediction logic:
  - Win/Draw/Loss probabilities from the Elo expected-score formula with a
    rating-gap-dependent draw model.
  - Home advantage (+75 Elo) and user-supplied form/news adjustments shift a
    team's effective rating before probabilities are computed.
  - Tournament odds come from simulating a seeded 32-team bracket thousands
    of times (knockout win probabilities are slightly compressed toward 50%
    to reflect extra-time/penalty variance).
- `js/app.js` — DOM wiring and rendering of results in the analyst output
  format.

## Updating the data

Team ratings in `js/teams.js` are **approximate, illustrative estimates** —
not a live feed. To improve accuracy, update `rating`, `attack`, `defense`,
and `profile` for each team using current FIFA/Elo rankings and squad news,
or add/remove teams as needed (the tournament simulation always uses the
top 32 by `rating`).

## Limitations

- No live data integration (rankings, injuries, lineups, weather, etc.).
- The model doesn't account for group-stage draws, travel, altitude, or
  individual player availability beyond the manual form/news sliders.
- Football has high inherent variance — treat all output as a probabilistic
  estimate for analysis/entertainment, not a prediction of certainty.
