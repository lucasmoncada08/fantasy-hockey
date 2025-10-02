/**
 * Draft Tracker Component
 * Shows current draft progress and upcoming picks
 */

import React from 'react';
import {
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  Chip,
  Divider
} from '@mui/material';
import { DraftState } from '../types/Player';

interface DraftTrackerProps {
  draftState: DraftState;
  myPicks: number[];
}

const DraftTracker: React.FC<DraftTrackerProps> = ({ draftState, myPicks }) => {
  // Calculate next few picks
  const getNextPicks = (currentPick: number, count: number = 5) => {
    const picks = [];
    for (let i = 0; i < count; i++) {
      picks.push(currentPick + i);
    }
    return picks;
  };

  const nextPicks = getNextPicks(draftState.currentPick, 8);

  const isMyPick = (pickNumber: number) => myPicks.includes(pickNumber);

  const getCurrentRound = (pickNumber: number) => Math.ceil(pickNumber / 12);

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Draft Progress
      </Typography>

      {/* Current Round Info */}
      <Box mb={2}>
        <Typography variant="body2" color="textSecondary">
          Round {getCurrentRound(draftState.currentPick)}
        </Typography>
        <Typography variant="body1">
          Pick {draftState.currentPick} of {12 * 20}
        </Typography>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* My Roster Progress */}
      <Box mb={2}>
        <Typography variant="subtitle2" gutterBottom>
          My Roster ({draftState.myRoster.length})
        </Typography>
        {draftState.myRoster.length > 0 ? (
          <List dense>
            {draftState.myRoster.map((player, index) => (
              <ListItem key={player.id} sx={{ py: 0.5, px: 0 }}>
                <ListItemText
                  primary={
                    <Typography variant="body2">
                      {player.name}
                    </Typography>
                  }
                  secondary={
                    <Box display="flex" gap={0.5}>
                      <Chip label={player.team} size="small" />
                      {player.positions.map(pos => (
                        <Chip key={pos} label={pos} size="small" variant="outlined" />
                      ))}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography variant="body2" color="textSecondary">
            No players drafted yet
          </Typography>
        )}
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Upcoming Picks */}
      <Typography variant="subtitle2" gutterBottom>
        Upcoming Picks
      </Typography>

      <List dense>
        {nextPicks.map((pickNumber) => (
          <ListItem
            key={pickNumber}
            sx={{
              py: 0.5,
              px: 1,
              bgcolor: isMyPick(pickNumber) ? 'primary.light' : 'transparent',
              borderRadius: 1,
              mb: 0.5
            }}
          >
            <ListItemText
              primary={
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography
                    variant="body2"
                    color={isMyPick(pickNumber) ? 'primary.contrastText' : 'textPrimary'}
                    fontWeight={isMyPick(pickNumber) ? 'bold' : 'normal'}
                  >
                    Pick {pickNumber}
                  </Typography>
                  {isMyPick(pickNumber) && (
                    <Chip
                      label="MY PICK"
                      size="small"
                      color="primary"
                      variant="filled"
                    />
                  )}
                  {pickNumber === draftState.currentPick && !isMyPick(pickNumber) && (
                    <Chip
                      label="CURRENT"
                      size="small"
                      color="secondary"
                      variant="outlined"
                    />
                  )}
                </Box>
              }
              secondary={
                <Typography
                  variant="caption"
                  color={isMyPick(pickNumber) ? 'primary.contrastText' : 'textSecondary'}
                >
                  Round {getCurrentRound(pickNumber)}
                  {pickNumber <= draftState.currentPick && ' (Complete)'}
                </Typography>
              }
            />
          </ListItem>
        ))}
      </List>

      {/* Next My Pick */}
      {(() => {
        const nextMyPick = myPicks.find(pick => pick > draftState.currentPick);
        if (nextMyPick) {
          return (
            <Box mt={2} p={1} bgcolor="primary.light" borderRadius={1}>
              <Typography variant="body2" color="primary.contrastText" textAlign="center">
                Next pick: #{nextMyPick} (Round {getCurrentRound(nextMyPick)})
              </Typography>
              <Typography variant="caption" color="primary.contrastText" textAlign="center" display="block">
                {nextMyPick - draftState.currentPick} picks away
              </Typography>
            </Box>
          );
        }
        return null;
      })()}
    </Paper>
  );
};

export default DraftTracker;