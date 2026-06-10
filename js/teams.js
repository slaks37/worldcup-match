/*
 * Illustrative national-team strength dataset.
 *
 * `rating` is an Elo-style strength score (roughly 1500-2150).
 * `attack` / `defense` are 0-100 sub-ratings used to describe tactical
 * matchups and shape "Expected Match Dynamics" output.
 * `profile` is a short, human-readable scouting note.
 *
 * These values are approximate, illustrative estimates based on general
 * footballing knowledge and are NOT live data. For real predictions,
 * update ratings using current FIFA/Elo rankings, squad news, injuries
 * and suspensions before relying on the output.
 */

const TEAMS = [
  { id: "argentina", name: "Argentina", confederation: "CONMEBOL", rating: 2090, attack: 90, defense: 86, profile: "Reigning champions with a Messi-led golden generation; elite balance of flair and defensive solidity." },
  { id: "france", name: "France", confederation: "UEFA", rating: 2060, attack: 92, defense: 82, profile: "Explosive pace and attacking depth; defense occasionally exposed to individual errors." },
  { id: "spain", name: "Spain", confederation: "UEFA", rating: 2055, attack: 89, defense: 84, profile: "Possession-based control with a technically gifted, dynamic young midfield." },
  { id: "england", name: "England", confederation: "UEFA", rating: 2020, attack: 88, defense: 83, profile: "Deep pool of attacking talent; historically inconsistent under knockout pressure." },
  { id: "brazil", name: "Brazil", confederation: "CONMEBOL", rating: 2010, attack: 91, defense: 80, profile: "Individual flair and pace up front; defensive organization remains a question mark." },
  { id: "portugal", name: "Portugal", confederation: "UEFA", rating: 2000, attack: 87, defense: 82, profile: "Balanced squad blending experienced leadership with emerging young talent." },
  { id: "netherlands", name: "Netherlands", confederation: "UEFA", rating: 1975, attack: 85, defense: 83, profile: "Disciplined system, strong aerial presence, well-organized defensive structure." },
  { id: "germany", name: "Germany", confederation: "UEFA", rating: 1960, attack: 84, defense: 81, profile: "Squad in transition; technical quality but lacking previous tournament dominance." },
  { id: "belgium", name: "Belgium", confederation: "UEFA", rating: 1955, attack: 83, defense: 80, profile: "Aging golden generation transitioning toward younger talent." },
  { id: "italy", name: "Italy", confederation: "UEFA", rating: 1950, attack: 82, defense: 85, profile: "Defensively resilient and tactically disciplined; attacking output can be inconsistent." },
  { id: "croatia", name: "Croatia", confederation: "UEFA", rating: 1940, attack: 80, defense: 82, profile: "Experienced midfield control and strong tournament pedigree despite an aging core." },
  { id: "colombia", name: "Colombia", confederation: "CONMEBOL", rating: 1935, attack: 84, defense: 78, profile: "Dynamic, high-tempo attacking talent with improved cohesion under recent management." },
  { id: "morocco", name: "Morocco", confederation: "CAF", rating: 1930, attack: 80, defense: 85, profile: "Disciplined defensive block with a proven ability to upset higher-ranked sides." },
  { id: "uruguay", name: "Uruguay", confederation: "CONMEBOL", rating: 1925, attack: 82, defense: 81, profile: "Combative and well-organized, with a strong forward partnership." },
  { id: "serbia", name: "Serbia", confederation: "UEFA", rating: 1900, attack: 83, defense: 76, profile: "Strong individual attacking quality, but the defense can be exposed in transition." },
  { id: "switzerland", name: "Switzerland", confederation: "UEFA", rating: 1890, attack: 78, defense: 83, profile: "Organized and efficient; historically difficult to break down." },
  { id: "senegal", name: "Senegal", confederation: "CAF", rating: 1885, attack: 81, defense: 79, profile: "Athletic, fast in transition, with a strong physical presence." },
  { id: "denmark", name: "Denmark", confederation: "UEFA", rating: 1880, attack: 79, defense: 80, profile: "Solid and consistent all-around performers." },
  { id: "ecuador", name: "Ecuador", confederation: "CONMEBOL", rating: 1870, attack: 78, defense: 79, profile: "Young squad with strong defensive organization and a physical edge." },
  { id: "austria", name: "Austria", confederation: "UEFA", rating: 1865, attack: 79, defense: 78, profile: "High-intensity pressing system with strong squad cohesion." },
  { id: "japan", name: "Japan", confederation: "AFC", rating: 1875, attack: 80, defense: 78, profile: "High pressing and technical quality, with a history of upsetting top-ranked sides." },
  { id: "iran", name: "Iran", confederation: "AFC", rating: 1850, attack: 75, defense: 80, profile: "Defensively organized, dangerous on the counter-attack." },
  { id: "south-korea", name: "South Korea", confederation: "AFC", rating: 1830, attack: 78, defense: 76, profile: "Pace and technical quality, often reliant on a small group of star players." },
  { id: "ukraine", name: "Ukraine", confederation: "UEFA", rating: 1825, attack: 77, defense: 77, profile: "Resilient and motivated, with decent technical quality throughout." },
  { id: "turkey", name: "Turkey", confederation: "UEFA", rating: 1820, attack: 79, defense: 75, profile: "Talented squad that can be inconsistent in discipline and game management." },
  { id: "poland", name: "Poland", confederation: "UEFA", rating: 1815, attack: 78, defense: 75, profile: "Reliant on individual quality up front, with inconsistent collective form." },
  { id: "usa", name: "United States", confederation: "CONCACAF", rating: 1820, attack: 78, defense: 76, profile: "Young, athletic squad with growing depth and a home-tournament advantage." },
  { id: "norway", name: "Norway", confederation: "UEFA", rating: 1810, attack: 80, defense: 74, profile: "Elite individual attacking talent, but the defense remains a question mark." },
  { id: "mexico", name: "Mexico", confederation: "CONCACAF", rating: 1815, attack: 77, defense: 75, profile: "Technical players with strong group-stage history but recurring knockout struggles." },
  { id: "canada", name: "Canada", confederation: "CONCACAF", rating: 1800, attack: 78, defense: 74, profile: "Athletic and direct, with growing tournament experience." },
  { id: "sweden", name: "Sweden", confederation: "UEFA", rating: 1800, attack: 76, defense: 76, profile: "Well-organized and physical, though lacking standout individual quality." },
  { id: "wales", name: "Wales", confederation: "UEFA", rating: 1780, attack: 74, defense: 76, profile: "Compact defensive setup with limited attacking depth." },
  { id: "algeria", name: "Algeria", confederation: "CAF", rating: 1785, attack: 77, defense: 75, profile: "Talented attacking players, but defensive structure can be inconsistent." },
  { id: "australia", name: "Australia", confederation: "AFC", rating: 1770, attack: 74, defense: 76, profile: "Physical and well-drilled, without a great deal of standout star quality." },
  { id: "tunisia", name: "Tunisia", confederation: "CAF", rating: 1775, attack: 74, defense: 77, profile: "Defensively organized with limited attacking output." },
  { id: "egypt", name: "Egypt", confederation: "CAF", rating: 1770, attack: 76, defense: 75, profile: "Often reliant on individual brilliance, with moderate squad depth." },
  { id: "nigeria", name: "Nigeria", confederation: "CAF", rating: 1760, attack: 77, defense: 73, profile: "Athletic and talented, but lacking consistent tactical organization." },
  { id: "ghana", name: "Ghana", confederation: "CAF", rating: 1730, attack: 74, defense: 73, profile: "Young, promising squad still building tournament experience." },
  { id: "saudi-arabia", name: "Saudi Arabia", confederation: "AFC", rating: 1715, attack: 72, defense: 74, profile: "Well-organized and capable of upsets, with limited overall squad depth." },
  { id: "costa-rica", name: "Costa Rica", confederation: "CONCACAF", rating: 1720, attack: 71, defense: 75, profile: "Defensively solid with limited attacking threat." },
  { id: "panama", name: "Panama", confederation: "CONCACAF", rating: 1710, attack: 70, defense: 74, profile: "Compact and disciplined, but lacking squad depth." },
  { id: "qatar", name: "Qatar", confederation: "AFC", rating: 1650, attack: 70, defense: 72, profile: "Tournament-host experience, but modest overall squad quality." },
  { id: "jordan", name: "Jordan", confederation: "AFC", rating: 1690, attack: 70, defense: 73, profile: "Tournament debutants, defensively organized but limited at this level." },
  { id: "new-zealand", name: "New Zealand", confederation: "OFC", rating: 1650, attack: 68, defense: 72, profile: "Limited top-level experience, organized but typically outmatched physically." },
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { TEAMS };
}
