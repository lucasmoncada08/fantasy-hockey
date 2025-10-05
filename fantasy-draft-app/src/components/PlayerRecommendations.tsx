/**
 * Player Recommendations Component
 * Shows top available players with position-based recommendations
 */

import React, { useMemo } from 'react';
import {
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Alert,
  Tooltip
} from '@mui/material';
import { Add as AddIcon, Star as StarIcon, NightsStay as NightsStayIcon } from '@mui/icons-material';
import { Player, PositionNeed, Position } from '../types/Player';
import { PlayerAnalytics, formatVORP, formatScarcityIndex, getVORPTier } from '../utils/playerAnalytics';

interface PlayerRecommendationsProps {
  availablePlayers: Player[];
  positionNeeds: PositionNeed[];
  playerAnalytics: Map<string, PlayerAnalytics>;
  isMyPick: boolean;
  onPlayerDrafted: (player: Player, isMyPick?: boolean) => void;
}

const PlayerRecommendations: React.FC<PlayerRecommendationsProps> = ({
  availablePlayers,
  positionNeeds,
  playerAnalytics,
  isMyPick,
  onPlayerDrafted
}) => {
  // Get positions that we still need
  const neededPositions = useMemo(() => {
    return positionNeeds
      .filter(need => need.filled < need.needed)
      .sort((a, b) => {
        // Sort by priority and remaining need
        const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        const aPriority = priorityOrder[a.priority] || 0;
        const bPriority = priorityOrder[b.priority] || 0;

        if (aPriority !== bPriority) return bPriority - aPriority;
        return (a.needed - a.filled) - (b.needed - b.filled);
      });
  }, [positionNeeds]);

  // Get best available players by position
  const getTopPlayersForPosition = (position: Position, limit: number = 5) => {
    return availablePlayers
      .filter(player => player.positions.includes(position))
      .slice(0, limit);
  };

  // Overall best available (regardless of position)
  const bestAvailable = useMemo(() => {
    return availablePlayers.slice(0, 10);
  }, [availablePlayers]);

  const getPositionColor = (position: string) => {
    switch (position) {
      case 'C': return 'primary';
      case 'LW': return 'secondary';
      case 'RW': return 'secondary';
      case 'D': return 'warning';
      case 'G': return 'success';
      default: return 'default';
    }
  };

  const PlayerListItem: React.FC<{ player: Player; showPositionNeed?: boolean }> = ({
    player,
    showPositionNeed = false
  }) => (
    <ListItem
      sx={{
        border: '1px solid #e0e0e0',
        borderRadius: 1,
        mb: 1,
        bgcolor: isMyPick ? '#f3f4f6' : 'white'
      }}
    >
      <ListItemText
        primary={
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="body1" fontWeight="bold">
              {player.name}
            </Typography>
            {showPositionNeed && (
              <StarIcon color="warning" sx={{ fontSize: 16 }} />
            )}
            {player.offDaysHeavy && (
              <Tooltip title="Off-Nights Heavy Schedule" arrow>
                <NightsStayIcon sx={{ fontSize: 16, color: '#9C27B0' }} />
              </Tooltip>
            )}
          </Box>
        }
        secondary={
          <Box>
            <Box display="flex" gap={0.5} mt={0.5} mb={0.5}>
              <Chip label={player.team} size="small" />
              {player.positions.map(pos => (
                <Chip
                  key={pos}
                  label={pos}
                  size="small"
                  color={getPositionColor(pos) as any}
                  variant="outlined"
                />
              ))}
            </Box>
            <Typography variant="caption" color="textSecondary">
              {player.fantasyPoints.toFixed(1)} pts •
              {Math.round(player.goals)}G {Math.round(player.assists)}A {Math.round(player.points)}P •
              {player.overallRank && `Rank #${player.overallRank}`}
            </Typography>
            {(() => {
              const analytics = playerAnalytics.get(player.id);
              if (!analytics) return null;
              const tier = getVORPTier(analytics.vorp);
              return (
                <Box display="flex" gap={1} mt={0.5}>
                  <Typography
                    variant="caption"
                    sx={{
                      color: tier.color,
                      fontWeight: analytics.vorp > 0 ? 'bold' : 'normal',
                      fontSize: '0.7rem'
                    }}
                  >
                    VORP: {formatVORP(analytics.vorp)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: analytics.scarcityIndex > 0 ? '#4CAF50' : '#F44336',
                      fontWeight: Math.abs(analytics.scarcityIndex) > 20 ? 'bold' : 'normal',
                      fontSize: '0.7rem'
                    }}
                  >
                    SI: {formatScarcityIndex(analytics.scarcityIndex)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'text.secondary',
                      fontSize: '0.7rem'
                    }}
                  >
                    {tier.tier}
                  </Typography>
                </Box>
              );
            })()}
          </Box>
        }
      />
      <ListItemSecondaryAction>
        <IconButton
          edge="end"
          onClick={() => onPlayerDrafted(player, isMyPick)}
          color={isMyPick ? "primary" : "default"}
          size="small"
        >
          <AddIcon />
        </IconButton>
      </ListItemSecondaryAction>
    </ListItem>
  );

  return (
    <Box>
      {/* My Pick Alert */}
      {isMyPick && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <strong>It's your pick!</strong> Consider your position needs below.
        </Alert>
      )}

      {/* Position-Based Recommendations */}
      {neededPositions.length > 0 && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Recommended by Position Need
          </Typography>

          {neededPositions.slice(0, 2).map((need) => (
            <Box key={need.position} mb={2}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Typography variant="subtitle1" fontWeight="bold">
                  {need.position} Players
                </Typography>
                <Chip
                  label={`Need ${need.needed - need.filled} more`}
                  size="small"
                  color="warning"
                  variant="outlined"
                />
                <Chip
                  label={need.priority}
                  size="small"
                  color={need.priority === 'HIGH' ? 'error' : 'warning'}
                />
              </Box>

              <List dense>
                {getTopPlayersForPosition(need.position, 3).map((player) => (
                  <PlayerListItem
                    key={player.id}
                    player={player}
                    showPositionNeed={true}
                  />
                ))}
              </List>
            </Box>
          ))}
        </Paper>
      )}

      {/* Best Available Overall */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Best Available Players
        </Typography>

        <List dense>
          {bestAvailable.map((player) => (
            <PlayerListItem
              key={player.id}
              player={player}
            />
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default PlayerRecommendations;