/*
 * Core prediction logic for the World Cup Match & Tournament Predictor.
 *
 * This module is intentionally framework-free so it can run in the
 * browser or under Node (e.g. for tests).
 *
 * METHODOLOGY (summary)
 * - Each team has an Elo-style `rating`. Win/draw/loss probabilities for a
 *   single match are derived from the rating difference using the standard
 *   Elo expected-score formula, with an additional draw model.
 * - Home advantage and user-supplied "form / team news" adjustments shift a
 *   team's effective rating up or down before probabilities are computed.
 * - Tournament outcomes are estimated via Monte Carlo simulation of a
 *   32-team single-elimination bracket, seeded so the strongest teams are
 *   spread across the draw (standard bracket seeding).
 *
 * All outputs are probabilistic estimates, not guarantees.
 */

const HOME_ADVANTAGE = 75; // Elo points added for the home team
const FORM_SCALE = 6; // Elo points per "form/news" slider unit (-10..+10)
const KNOCKOUT_COMPRESSION = 0.85; // shrinks favorite's edge for one-off knockout matches

/** Standard Elo expected-score formula: P(A) + 0.5 * P(draw). */
function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Win/Draw/Loss probabilities for a single match given two effective ratings.
 * Draw probability shrinks as the rating gap widens (mismatches are less
 * likely to end level), with a floor to keep upsets/draws plausible.
 */
function matchProbabilities(effRatingA, effRatingB) {
  const dr = effRatingA - effRatingB;
  const expA = expectedScore(effRatingA, effRatingB);
  const drawProb = Math.max(0.18, 0.30 - Math.abs(dr) / 1000);

  let pA = expA - drawProb / 2;
  let pB = 1 - expA - drawProb / 2;

  // Keep probabilities sane even for extreme mismatches.
  pA = Math.min(0.96, Math.max(0.02, pA));
  pB = Math.min(0.96, Math.max(0.02, pB));
  const pDraw = Math.max(0.02, 1 - pA - pB);

  // Renormalize in case clamping pushed the total away from 1.
  const total = pA + pB + pDraw;
  return { pA: pA / total, pDraw: pDraw / total, pB: pB / total };
}

/**
 * Maps the leading probability to a 0-100 confidence score.
 * ~33% (toss-up) -> low confidence; ~85%+ (heavy favorite) -> high confidence.
 */
function confidenceLevel(probs) {
  const maxP = Math.max(probs.pA, probs.pDraw, probs.pB);
  const raw = ((maxP - 0.34) / (0.85 - 0.34)) * 90 + 5;
  return Math.round(Math.min(95, Math.max(5, raw)));
}

/**
 * Single-match, no-draw win probability for team A, used for knockout
 * simulations. Compresses the favorite's edge slightly to reflect the
 * extra variance of extra-time/penalty shootouts.
 */
function knockoutWinProbability(ratingA, ratingB) {
  const expA = expectedScore(ratingA, ratingB);
  return 0.5 + (expA - 0.5) * KNOCKOUT_COMPRESSION;
}

/**
 * Builds a full match prediction following the analyst output format:
 * Prediction Summary, Key Reasons, Risk Factors, Expected Match Dynamics.
 *
 * @param {object} teamA
 * @param {object} teamB
 * @param {object} options
 * @param {"neutral"|"A"|"B"} options.venue - which team (if any) is the host
 * @param {number} options.formAdjA - -10..+10 "team news" adjustment for A
 * @param {number} options.formAdjB - -10..+10 "team news" adjustment for B
 */
function predictMatch(teamA, teamB, options = {}) {
  const venue = options.venue || "neutral";
  const formAdjA = options.formAdjA || 0;
  const formAdjB = options.formAdjB || 0;

  let effRatingA = teamA.rating + formAdjA * FORM_SCALE;
  let effRatingB = teamB.rating + formAdjB * FORM_SCALE;

  if (venue === "A") effRatingA += HOME_ADVANTAGE;
  if (venue === "B") effRatingB += HOME_ADVANTAGE;

  const probs = matchProbabilities(effRatingA, effRatingB);
  const confidence = confidenceLevel(probs);

  let predictedWinner;
  if (probs.pA > probs.pB && probs.pA > probs.pDraw) predictedWinner = teamA.name;
  else if (probs.pB > probs.pA && probs.pB > probs.pDraw) predictedWinner = teamB.name;
  else predictedWinner = "Draw";

  const ctx = { teamA, teamB, venue, formAdjA, formAdjB, effRatingA, effRatingB, probs };

  return {
    predictedWinner,
    confidence,
    probabilities: probs,
    keyReasons: buildKeyReasons(ctx),
    riskFactors: buildRiskFactors(ctx),
    matchDynamics: buildMatchDynamics(ctx),
  };
}

function buildKeyReasons(ctx) {
  const { teamA, teamB, venue, formAdjA, formAdjB, effRatingA, effRatingB } = ctx;
  const reasons = [];
  const diff = effRatingA - effRatingB;

  if (Math.abs(diff) >= 30) {
    const stronger = diff > 0 ? teamA : teamB;
    const weaker = diff > 0 ? teamB : teamA;
    reasons.push(
      `${stronger.name} holds a clear edge in current squad strength over ${weaker.name} (effective rating ${Math.round(diff > 0 ? effRatingA : effRatingB)} vs ${Math.round(diff > 0 ? effRatingB : effRatingA)}).`
    );
  } else {
    reasons.push(`${teamA.name} and ${teamB.name} are closely matched in overall strength, pointing to a tightly contested game.`);
  }

  if (teamA.attack - teamB.defense >= 8) {
    reasons.push(`${teamA.name}'s attack (rating ${teamA.attack}) looks well placed to create chances against ${teamB.name}'s defense (rating ${teamB.defense}).`);
  }
  if (teamB.attack - teamA.defense >= 8) {
    reasons.push(`${teamB.name}'s attack (rating ${teamB.attack}) poses a real threat to ${teamA.name}'s defense (rating ${teamA.defense}).`);
  }

  if (venue === "A") reasons.push(`${teamA.name} plays as the host nation, an advantage historically worth roughly +${HOME_ADVANTAGE} Elo points in expected performance.`);
  if (venue === "B") reasons.push(`${teamB.name} plays as the host nation, an advantage historically worth roughly +${HOME_ADVANTAGE} Elo points in expected performance.`);

  if (formAdjA >= 3) reasons.push(`Recent form/team news points to ${teamA.name} being in good shape heading into this match.`);
  if (formAdjA <= -3) reasons.push(`Recent form/team news (e.g. injuries, suspensions) is a notable negative for ${teamA.name}.`);
  if (formAdjB >= 3) reasons.push(`Recent form/team news points to ${teamB.name} being in good shape heading into this match.`);
  if (formAdjB <= -3) reasons.push(`Recent form/team news (e.g. injuries, suspensions) is a notable negative for ${teamB.name}.`);

  reasons.push(`${teamA.name}: ${teamA.profile}`);
  reasons.push(`${teamB.name}: ${teamB.profile}`);

  return reasons.slice(0, 6);
}

function buildRiskFactors(ctx) {
  const { teamA, teamB, probs } = ctx;
  const risks = [];
  const gap = Math.abs(probs.pA - probs.pB);

  if (gap < 0.10) {
    risks.push("Probabilities are very close, so a single goal, refereeing decision, or moment of individual quality could decide the outcome.");
  } else {
    risks.push("The favorite is not overwhelming — an upset remains a realistic possibility, especially if the underdog scores first.");
  }

  if (teamA.defense <= 78 || teamB.defense <= 78) {
    const weakerDef = teamA.defense <= teamB.defense ? teamA : teamB;
    risks.push(`${weakerDef.name}'s defensive rating (${weakerDef.defense}) is on the lower side, raising the chance of a high-scoring or chaotic game.`);
  }

  risks.push("Squad rotation, fatigue from previous matches, late injuries, or suspensions could materially change either lineup before kickoff.");
  risks.push("Refereeing decisions (penalties, red cards, VAR reviews) can disproportionately affect close, high-stakes matches.");

  return risks.slice(0, 4);
}

function buildMatchDynamics(ctx) {
  const { teamA, teamB } = ctx;
  const avgAttack = (teamA.attack + teamB.attack) / 2;
  const avgDefense = (teamA.defense + teamB.defense) / 2;

  let tactical;
  if (avgAttack - avgDefense >= 4) {
    tactical = "Both sides carry attacking quality that may outstrip the defenses on show, suggesting an open game with chances for both teams.";
  } else if (avgDefense - avgAttack >= 4) {
    tactical = "Defensive organization on both sides looks likely to dominate, pointing to a cagey, low-scoring contest decided by fine margins.";
  } else {
    tactical = "A balanced matchup between bat and ball — expect spells of both control and counter-attacking opportunity for each side.";
  }

  return {
    tactical,
    teamA: {
      name: teamA.name,
      strengths: describeStrengths(teamA),
      weaknesses: describeWeaknesses(teamA),
    },
    teamB: {
      name: teamB.name,
      strengths: describeStrengths(teamB),
      weaknesses: describeWeaknesses(teamB),
    },
  };
}

function describeStrengths(team) {
  const points = [];
  if (team.attack >= 85) points.push(`Elite attacking talent (rating ${team.attack}).`);
  else if (team.attack >= 78) points.push(`Solid attacking options (rating ${team.attack}).`);
  if (team.defense >= 83) points.push(`Strong defensive structure (rating ${team.defense}).`);
  if (team.rating >= 1980) points.push("Squad depth among the deepest in the tournament.");
  points.push(team.profile);
  return points;
}

function describeWeaknesses(team) {
  const points = [];
  if (team.defense < 78) points.push(`Defense (rating ${team.defense}) can be vulnerable against quality attacks.`);
  if (team.attack < 76) points.push(`Attacking output (rating ${team.attack}) may struggle against well-organized defenses.`);
  if (team.rating < 1800) points.push("Lacks the squad depth of the tournament's top-rated teams.");
  if (points.length === 0) points.push("No glaring weaknesses, but margins at this level are thin and form can fluctuate.");
  return points;
}

/**
 * Standard single-elimination bracket seeding (e.g. 1 vs 32, 16 vs 17, ...)
 * so that the top seeds can only meet in later rounds.
 * Returns an array of 1-indexed seed numbers in bracket order.
 */
function seedOrder(size) {
  let order = [1];
  while (order.length < size) {
    const len = order.length * 2;
    const next = [];
    for (const seed of order) {
      next.push(seed);
      next.push(len + 1 - seed);
    }
    order = next;
  }
  return order;
}

/**
 * Runs a Monte Carlo simulation of a single-elimination World Cup-style
 * bracket using the top `bracketSize` teams by rating (seeded so the
 * strongest teams are spread across the draw).
 *
 * @param {object[]} teams - full team pool
 * @param {number} bracketSize - must be a power of two (default 32)
 * @param {number} numSimulations
 * @param {function} rng - returns a float in [0,1); injectable for testing
 */
function simulateTournament(teams, bracketSize = 32, numSimulations = 5000, rng = Math.random) {
  const seeded = [...teams].sort((a, b) => b.rating - a.rating).slice(0, bracketSize);
  const order = seedOrder(bracketSize);
  const bracket = order.map((seed) => seeded[seed - 1]);

  const championships = new Map(seeded.map((t) => [t.id, 0]));

  for (let sim = 0; sim < numSimulations; sim++) {
    let round = bracket;
    while (round.length > 1) {
      const next = [];
      for (let i = 0; i < round.length; i += 2) {
        const a = round[i];
        const b = round[i + 1];
        const pA = knockoutWinProbability(a.rating, b.rating);
        next.push(rng() < pA ? a : b);
      }
      round = next;
    }
    const champion = round[0];
    championships.set(champion.id, championships.get(champion.id) + 1);
  }

  const results = seeded
    .map((team) => ({
      team,
      championships: championships.get(team.id),
      probability: championships.get(team.id) / numSimulations,
    }))
    .sort((a, b) => b.probability - a.probability);

  return { bracket, results, numSimulations };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    HOME_ADVANTAGE,
    FORM_SCALE,
    expectedScore,
    matchProbabilities,
    confidenceLevel,
    knockoutWinProbability,
    predictMatch,
    seedOrder,
    simulateTournament,
  };
}
