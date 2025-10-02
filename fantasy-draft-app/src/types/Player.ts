/**
 * Fantasy Hockey Player Types
 */

export interface Player {
  id: string;
  name: string;
  team: string;
  positions: Position[];
  age?: number;

  // Basic projections
  gamesPlayed: number;
  goals: number;
  assists: number;
  points: number;
  plusMinus: number;
  penaltyMinutes: number;
  powerPlayPoints: number;
  shotsOnGoal: number;
  hits?: number;
  blocks?: number;

  // Time on ice
  averageTimeOnIce?: string;
  powerPlayTimeOnIce?: number;

  // Calculated fantasy values
  fantasyPoints: number;
  valueOverReplacement: number;
  positionRank: number;
  overallRank: number;

  // Draft context
  adp?: number; // Average Draft Position
  adpDifference?: number;

  // Team context indicators
  easySchedule?: boolean;
  offDaysHeavy?: boolean;
  contractYear?: boolean;

  // Status
  isDrafted: boolean;
  draftedBy?: string;
  draftPosition?: number;

  // Keeper status
  isKeeper?: boolean;
  keeperCost?: number;
}

export interface GoaliePlayer extends Omit<Player, 'goals' | 'assists' | 'points' | 'plusMinus' | 'penaltyMinutes' | 'powerPlayPoints' | 'shotsOnGoal'> {
  // Goalie specific stats
  wins: number;
  losses: number;
  overtimeLosses: number;
  saves: number;
  goalsAgainst: number;
  shutouts: number;
  savePercentage: number;
  goalsAgainstAverage: number;
  gamesStarted: number;
}

export type Position = 'C' | 'LW' | 'RW' | 'D' | 'G';

export interface LeagueSettings {
  // Scoring
  goals: number;
  assists: number;
  powerPlayPoints: number;
  shortHandedGoals: number;
  shortHandedAssists: number;
  gameWinningGoals: number;
  shotsOnGoal: number;
  hits: number;
  blocks: number;

  // Goalie scoring
  wins: number;
  losses: number;
  goalsAgainst: number;
  saves: number;
  shutouts: number;

  // League structure
  teams: number;
  positionRequirements: {
    centers: number;
    leftWingers: number;
    rightWingers: number;
    defensemen: number;
    goalies: number;
    utility: number;
    bench: number;
  };
}

export interface DraftState {
  currentPick: number;
  currentTeam: number;
  myTeam: number;
  myPicks: number[];
  draftedPlayers: Player[];
  myRoster: Player[];
}

export interface PositionNeed {
  position: Position;
  needed: number;
  filled: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface ValueTier {
  position: Position;
  tier: number;
  players: Player[];
  avgValue: number;
  dropoff?: number; // Points drop to next tier
}