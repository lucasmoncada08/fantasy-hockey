/**
 * Player Analytics Utilities
 * Calculates VORP, Scarcity Index, and other advanced metrics
 */

import { Player, Position } from '../types/Player';

export interface PlayerAnalytics {
  vorp: number;
  scarcityIndex: number;
  positionRank: number;
  positionPercentile: number;
}

/**
 * Calculate Value Over Replacement Player (VORP) at each position
 * VORP = Player's Fantasy Points - Replacement Level Fantasy Points for Position
 *
 * Replacement level is typically defined as:
 * - For shallow positions (G): ~15th best player
 * - For medium positions (C, LW, RW): ~36th best player (3 per team * 12 teams)
 * - For deep positions (D): ~48th best player (4 per team * 12 teams)
 */
export function calculateVORP(players: Player[]): Map<string, PlayerAnalytics> {
  const analytics = new Map<string, PlayerAnalytics>();

  // Group players by position
  const playersByPosition = new Map<Position, Player[]>();

  // Initialize position groups
  const positions: Position[] = ['C', 'LW', 'RW', 'D', 'G'];
  positions.forEach(pos => playersByPosition.set(pos, []));

  // Categorize players by their positions
  players.forEach(player => {
    player.positions.forEach(position => {
      const positionPlayers = playersByPosition.get(position) || [];
      positionPlayers.push(player);
      playersByPosition.set(position, positionPlayers);
    });
  });

  // Sort each position by fantasy points and calculate VORP
  positions.forEach(position => {
    const positionPlayers = playersByPosition.get(position) || [];
    const sortedPlayers = [...positionPlayers].sort((a, b) => b.fantasyPoints - a.fantasyPoints);

    // Define replacement level thresholds
    const replacementThresholds = {
      'G': 15,   // ~1.25 goalies per team (15 total)
      'C': 36,   // ~3 centers per team (36 total)
      'LW': 36,  // ~3 left wingers per team (36 total)
      'RW': 36,  // ~3 right wingers per team (36 total)
      'D': 48,   // ~4 defensemen per team (48 total)
    };

    const replacementIndex = Math.min(
      replacementThresholds[position] - 1,
      sortedPlayers.length - 1
    );

    const replacementPoints = replacementIndex >= 0 && sortedPlayers[replacementIndex]
      ? sortedPlayers[replacementIndex].fantasyPoints
      : 0;

    // Calculate analytics for each player in this position
    sortedPlayers.forEach((player, index) => {
      const vorp = player.fantasyPoints - replacementPoints;
      const positionRank = index + 1;
      const positionPercentile = (1 - (index / sortedPlayers.length)) * 100;

      // Scarcity Index: measure of how much better a player is than average for position
      // Higher values indicate more scarce/valuable players
      const avgFantasyPoints = sortedPlayers.reduce((sum, p) => sum + p.fantasyPoints, 0) / sortedPlayers.length;
      const scarcityIndex = ((player.fantasyPoints - avgFantasyPoints) / avgFantasyPoints) * 100;

      // Store or update analytics (player might be eligible for multiple positions)
      const existingAnalytics = analytics.get(player.id);
      if (!existingAnalytics || vorp > existingAnalytics.vorp) {
        // Keep the best VORP across all eligible positions
        analytics.set(player.id, {
          vorp,
          scarcityIndex,
          positionRank,
          positionPercentile
        });
      }
    });
  });

  return analytics;
}

/**
 * Get the best position for a player based on VORP
 */
export function getBestPositionForPlayer(player: Player, players: Player[]): {
  position: Position;
  vorp: number;
  rank: number;
} {
  let bestPosition = player.positions[0];
  let bestVORP = -Infinity;
  let bestRank = Infinity;

  player.positions.forEach(position => {
    const positionPlayers = players
      .filter(p => p.positions.includes(position))
      .sort((a, b) => b.fantasyPoints - a.fantasyPoints);

    const rank = positionPlayers.findIndex(p => p.id === player.id) + 1;

    // Simple VORP calculation for this position
    const replacementThresholds = {
      'G': 15, 'C': 36, 'LW': 36, 'RW': 36, 'D': 48
    };

    const replacementIndex = Math.min(replacementThresholds[position] - 1, positionPlayers.length - 1);
    const replacementPoints = replacementIndex >= 0 ? positionPlayers[replacementIndex].fantasyPoints : 0;
    const vorp = player.fantasyPoints - replacementPoints;

    if (vorp > bestVORP) {
      bestVORP = vorp;
      bestPosition = position;
      bestRank = rank;
    }
  });

  return {
    position: bestPosition,
    vorp: bestVORP,
    rank: bestRank
  };
}

/**
 * Format VORP for display
 */
export function formatVORP(vorp: number): string {
  if (vorp > 0) {
    return `+${vorp.toFixed(1)}`;
  }
  return vorp.toFixed(1);
}

/**
 * Format Scarcity Index for display
 */
export function formatScarcityIndex(si: number): string {
  if (si > 0) {
    return `+${si.toFixed(0)}%`;
  }
  return `${si.toFixed(0)}%`;
}

/**
 * Get VORP tier description
 */
export function getVORPTier(vorp: number): { tier: string; color: string } {
  if (vorp >= 50) return { tier: 'Elite', color: '#4CAF50' };
  if (vorp >= 25) return { tier: 'Excellent', color: '#8BC34A' };
  if (vorp >= 10) return { tier: 'Very Good', color: '#CDDC39' };
  if (vorp >= 0) return { tier: 'Good', color: '#FFC107' };
  if (vorp >= -10) return { tier: 'Below Avg', color: '#FF9800' };
  return { tier: 'Poor', color: '#F44336' };
}