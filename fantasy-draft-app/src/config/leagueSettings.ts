/**
 * League Settings Configuration
 * Based on league-details.md
 */

import { LeagueSettings } from '../types/Player';

export const LEAGUE_SETTINGS: LeagueSettings = {
  // Forwards/Defensemen Scoring
  goals: 3,
  assists: 2,
  powerPlayPoints: 2, // PPP additional points
  shortHandedGoals: 3,
  shortHandedAssists: 2,
  gameWinningGoals: 4,
  shotsOnGoal: 0.2,
  hits: 0.5,
  blocks: 0.5,

  // Goaltenders Scoring
  wins: 4,
  losses: -1,
  goalsAgainst: -1,
  saves: 0.2,
  shutouts: 3,

  // League Structure
  teams: 12,
  positionRequirements: {
    centers: 2,        // C, C
    leftWingers: 2,    // LW, LW
    rightWingers: 2,   // RW, RW
    defensemen: 4,     // D, D, D, D
    goalies: 2,        // G, G
    utility: 1,        // Util
    bench: 4,          // BN, BN, BN, BN
  }
};

export const DRAFT_SETTINGS = {
  myPickPosition: 4,
  totalTeams: 12,
  // Snake draft: 1-12, then 12-1, repeat
  isSnakeDraft: true
};

// Calculate draft pick numbers for my team
export function getMyDraftPicks(rounds: number = 20): number[] {
  const picks: number[] = [];
  const { myPickPosition, totalTeams } = DRAFT_SETTINGS;

  for (let round = 1; round <= rounds; round++) {
    if (round % 2 === 1) {
      // Odd rounds: normal order
      picks.push((round - 1) * totalTeams + myPickPosition);
    } else {
      // Even rounds: reverse order
      picks.push((round - 1) * totalTeams + (totalTeams - myPickPosition + 1));
    }
  }

  return picks;
}

// Total roster spots per team: 2C + 2LW + 2RW + 4D + 2G + 1Util + 4BN = 17
export const TOTAL_ROSTER_SPOTS = 17;
export const TOTAL_DRAFT_PICKS = DRAFT_SETTINGS.totalTeams * TOTAL_ROSTER_SPOTS; // 12 teams × 17 = 204

// My draft picks for all rounds
export const MY_DRAFT_PICKS = getMyDraftPicks(TOTAL_ROSTER_SPOTS);

console.log(`My draft picks (${TOTAL_ROSTER_SPOTS} rounds):`, MY_DRAFT_PICKS);