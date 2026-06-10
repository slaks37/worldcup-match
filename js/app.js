/* UI wiring: populates controls, handles tabs, and renders prediction results. */

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  populateTeamSelects();
  initFormSliders();
  initMatchForm();
  initTournamentForm();
});

/* ---------------------------------------------------------------- */
/* Tabs                                                               */
/* ---------------------------------------------------------------- */

function initTabs() {
  const buttons = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
}

/* ---------------------------------------------------------------- */
/* Match Predictor                                                    */
/* ---------------------------------------------------------------- */

function populateTeamSelects() {
  const sorted = [...TEAMS].sort((a, b) => a.name.localeCompare(b.name));
  const teamA = document.getElementById("team-a");
  const teamB = document.getElementById("team-b");

  for (const team of sorted) {
    const optA = document.createElement("option");
    optA.value = team.id;
    optA.textContent = team.name;
    teamA.appendChild(optA);

    const optB = document.createElement("option");
    optB.value = team.id;
    optB.textContent = team.name;
    teamB.appendChild(optB);
  }

  // Sensible defaults
  teamA.value = "argentina";
  teamB.value = "france";
}

function initFormSliders() {
  const formA = document.getElementById("form-a");
  const formB = document.getElementById("form-b");
  const formAValue = document.getElementById("form-a-value");
  const formBValue = document.getElementById("form-b-value");

  formA.addEventListener("input", () => (formAValue.textContent = formA.value));
  formB.addEventListener("input", () => (formBValue.textContent = formB.value));
}

function initMatchForm() {
  const form = document.getElementById("match-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const teamAId = document.getElementById("team-a").value;
    const teamBId = document.getElementById("team-b").value;

    if (teamAId === teamBId) {
      alert("Please select two different teams.");
      return;
    }

    const teamA = TEAMS.find((t) => t.id === teamAId);
    const teamB = TEAMS.find((t) => t.id === teamBId);
    const venue = document.querySelector('input[name="venue"]:checked').value;
    const formAdjA = Number(document.getElementById("form-a").value);
    const formAdjB = Number(document.getElementById("form-b").value);

    const prediction = predictMatch(teamA, teamB, { venue, formAdjA, formAdjB });
    renderMatchPrediction(teamA, teamB, prediction);
  });
}

function pct(x) {
  return (x * 100).toFixed(1) + "%";
}

function renderMatchPrediction(teamA, teamB, prediction) {
  const { predictedWinner, confidence, probabilities, keyReasons, riskFactors, matchDynamics } = prediction;
  const container = document.getElementById("match-results");

  const pAWidth = Math.max(probabilities.pA * 100, 4);
  const pDrawWidth = Math.max(probabilities.pDraw * 100, 4);
  const pBWidth = Math.max(probabilities.pB * 100, 4);

  container.innerHTML = `
    <h3>Prediction Summary</h3>
    <div class="summary-line"><span class="label">Predicted winner</span><span class="value">${predictedWinner}</span></div>
    <div class="summary-line"><span class="label">Confidence level (0&ndash;100)</span><span class="value">${confidence}</span></div>

    <div class="prob-bar">
      <div class="seg-a" style="width:${pAWidth}%">${pct(probabilities.pA)}</div>
      <div class="seg-draw" style="width:${pDrawWidth}%">${pct(probabilities.pDraw)}</div>
      <div class="seg-b" style="width:${pBWidth}%">${pct(probabilities.pB)}</div>
    </div>
    <div class="prob-legend">
      <span><span class="swatch" style="background:var(--accent)"></span>${teamA.name} win: ${pct(probabilities.pA)}</span>
      <span><span class="swatch" style="background:#fbbf24"></span>Draw: ${pct(probabilities.pDraw)}</span>
      <span><span class="swatch" style="background:var(--accent-3)"></span>${teamB.name} win: ${pct(probabilities.pB)}</span>
    </div>

    <h3>Key Reasons</h3>
    <ul class="bullet-list">
      ${keyReasons.map((r) => `<li>${r}</li>`).join("")}
    </ul>

    <h3>Risk Factors</h3>
    <ul class="bullet-list">
      ${riskFactors.map((r) => `<li>${r}</li>`).join("")}
    </ul>

    <h3>Expected Match Dynamics</h3>
    <p>${matchDynamics.tactical}</p>
    <div class="dynamics-grid">
      <div class="team-block">
        <h4>${matchDynamics.teamA.name}</h4>
        <h5>Strengths</h5>
        <ul class="bullet-list">${matchDynamics.teamA.strengths.map((s) => `<li>${s}</li>`).join("")}</ul>
        <h5>Weaknesses</h5>
        <ul class="bullet-list">${matchDynamics.teamA.weaknesses.map((s) => `<li>${s}</li>`).join("")}</ul>
      </div>
      <div class="team-block">
        <h4>${matchDynamics.teamB.name}</h4>
        <h5>Strengths</h5>
        <ul class="bullet-list">${matchDynamics.teamB.strengths.map((s) => `<li>${s}</li>`).join("")}</ul>
        <h5>Weaknesses</h5>
        <ul class="bullet-list">${matchDynamics.teamB.weaknesses.map((s) => `<li>${s}</li>`).join("")}</ul>
      </div>
    </div>

    <p class="spinner-note">This is a probabilistic estimate based on the data in <code>js/teams.js</code>, not a guaranteed outcome.</p>
  `;

  container.classList.remove("hidden");
}

/* ---------------------------------------------------------------- */
/* Tournament Predictor                                               */
/* ---------------------------------------------------------------- */

function initTournamentForm() {
  const form = document.getElementById("tournament-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const numSimulations = Number(document.getElementById("sim-count").value);
    const status = document.getElementById("sim-status");
    const container = document.getElementById("tournament-results");

    status.textContent = "Running simulation...";
    container.classList.add("hidden");

    // Defer so the status message can paint before the (synchronous) simulation runs.
    setTimeout(() => {
      const { results, numSimulations: n } = simulateTournament(TEAMS, 32, numSimulations);
      renderTournamentPrediction(results, n);
      status.textContent = `Last run: ${n.toLocaleString()} simulated brackets across the top 32 rated teams.`;
    }, 30);
  });
}

function renderTournamentPrediction(results, numSimulations) {
  const container = document.getElementById("tournament-results");
  const top5 = results.slice(0, 5);
  const champion = top5[0];

  container.innerHTML = `
    <h3>Tournament Winner Forecast</h3>
    <div class="summary-line"><span class="label">Most likely champion</span><span class="value">${champion.team.name}</span></div>
    <div class="summary-line"><span class="label">Championship probability</span><span class="value">${pct(champion.probability)}</span></div>

    <table class="contenders">
      <thead>
        <tr><th>Rank</th><th>Team</th><th>Confederation</th><th>Rating</th><th>Title Probability</th></tr>
      </thead>
      <tbody>
        ${top5
          .map(
            (r, i) => `
          <tr class="${i === 0 ? "rank-1" : ""}">
            <td>${i + 1}</td>
            <td>${r.team.name}</td>
            <td>${r.team.confederation}</td>
            <td>${r.team.rating}</td>
            <td>${pct(r.probability)}</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>

    <h3>Why This Team Leads</h3>
    <ul class="bullet-list">
      ${buildWhyLeads(champion, results).map((r) => `<li>${r}</li>`).join("")}
    </ul>

    <h3>Alternative Scenarios</h3>
    <ul class="bullet-list">
      ${buildAlternatives(top5).map((r) => `<li>${r}</li>`).join("")}
    </ul>

    <h3>Final Assessment</h3>
    <p>
      Based on ${numSimulations.toLocaleString()} simulated brackets, ${champion.team.name} is the
      most likely champion at roughly ${pct(champion.probability)}, but the gap to the chasing
      pack is meaningful rather than decisive. Knockout football is high-variance &mdash; injuries,
      a single refereeing decision, or one bad day can change a team's run through the bracket.
      Treat these figures as a probabilistic baseline to be updated as squads, form, and the
      tournament draw become clearer, not as a certain outcome.
    </p>
  `;

  container.classList.remove("hidden");
}

function buildWhyLeads(champion, results) {
  const team = champion.team;
  const reasons = [];

  reasons.push(`${team.name} carries the highest strength rating in the field (${team.rating}), giving it the best per-match win expectancy on average across a knockout run.`);
  if (team.attack >= 85) reasons.push(`Its attack (rating ${team.attack}) ranks among the tournament's best, capable of breaking down well-organized defenses.`);
  if (team.defense >= 83) reasons.push(`A strong defensive foundation (rating ${team.defense}) reduces the chance of a single bad result derailing its run.`);
  reasons.push(`Scouting note: ${team.profile}`);

  const runnerUp = results[1];
  const gap = champion.probability - runnerUp.probability;
  if (gap > 0.03) {
    reasons.push(`${team.name}'s title probability leads the next-closest contender, ${runnerUp.team.name}, by roughly ${pct(gap)}, reflecting a real (if not overwhelming) edge.`);
  } else {
    reasons.push(`The race is tight at the top: ${team.name} leads ${runnerUp.team.name} by less than ${pct(0.03)}, so the favorite tag should be held loosely.`);
  }

  return reasons.slice(0, 4);
}

function buildAlternatives(top5) {
  const champion = top5[0];
  const scenarios = [];

  for (let i = 1; i < Math.min(top5.length, 4); i++) {
    const contender = top5[i].team;
    let condition;
    if (contender.attack >= champion.team.attack) {
      condition = `their attack (rating ${contender.attack}) continues to create high-quality chances against deeper defenses`;
    } else if (contender.defense >= champion.team.defense) {
      condition = `their defensive solidity (rating ${contender.defense}) limits ${champion.team.name}-caliber attacks to low-scoring, penalty-shootout-prone games`;
    } else {
      condition = `they avoid ${champion.team.name} and other top seeds until the final, taking advantage of a kinder bracket path`;
    }
    scenarios.push(`${contender.name} (${pct(top5[i].probability)} title chance) could win it if ${condition}.`);
  }

  scenarios.push(`A lower-seeded team could also break through via a single hot run of knockout form &mdash; this model assigns such outcomes a non-zero but smaller share of the simulated brackets.`);

  return scenarios;
}
