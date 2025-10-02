export interface PlayerStats {
    gamesPlayed: number;
    goals: number;
    assists: number;
    points: number;
    plusMinus: number;
    penaltyMinutes: number;
    powerPlayPoints: number;
    averageTimeOnIce?: string;
    shotsOnGoal: number;
}
export interface GoalieStats {
    gamesStarted: number;
    wins: number;
    losses: number;
    shutouts: number;
    minutes: number;
    overtimeLosses: number;
    goalsAgainstAverage: number;
    savePercentage: number;
}
export interface Player {
    rank: number;
    name: string;
    team: string;
    position: string;
    year2025Stats?: PlayerStats | GoalieStats;
    year2026Projections: PlayerStats | GoalieStats;
    fantasyPoints?: number;
    outlook?: string;
}
export interface ScrapingResult {
    players: Player[];
    totalScraped: number;
    lastPage: number;
}
//# sourceMappingURL=types.d.ts.map