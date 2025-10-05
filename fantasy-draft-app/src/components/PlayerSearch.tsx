/**
 * Player Search Component with Autocomplete
 * Allows searching and drafting players
 */

import React, { useState, useMemo } from 'react';
import {
  Autocomplete,
  TextField,
  Paper,
  Typography,
  Button,
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Tooltip
} from '@mui/material';
import { NightsStay as NightsStayIcon } from '@mui/icons-material';
import { Player } from '../types/Player';

interface PlayerSearchProps {
  players: Player[];
  onPlayerDrafted: (player: Player, isMyPick?: boolean) => void;
  isMyPick: boolean;
}

const PlayerSearch: React.FC<PlayerSearchProps> = ({
  players,
  onPlayerDrafted,
  isMyPick
}) => {
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [searchValue, setSearchValue] = useState('');

  // Filter top players for autocomplete (top 200 to keep it manageable)
  const searchablePlayers = useMemo(() => {
    return players.slice(0, 200);
  }, [players]);

  const handlePlayerSelect = (player: Player | null) => {
    setSelectedPlayer(player);
  };

  const handleDraftPlayer = (player: Player, forMyTeam: boolean = false) => {
    onPlayerDrafted(player, forMyTeam);
    setSelectedPlayer(null);
    setSearchValue('');
  };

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

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Player Search
      </Typography>

      {/* Autocomplete Search */}
      <Autocomplete
        options={searchablePlayers}
        getOptionLabel={(player) => `${player.name} (${player.team}) - ${player.positions.join('/')}`}
        value={selectedPlayer}
        onChange={(_, newValue) => handlePlayerSelect(newValue)}
        inputValue={searchValue}
        onInputChange={(_, newInputValue) => setSearchValue(newInputValue)}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Search players..."
            placeholder="Type player name..."
            fullWidth
            variant="outlined"
          />
        )}
        renderOption={(props, player) => (
          <Box component="li" {...props}>
            <Box display="flex" alignItems="center" gap={1} width="100%">
              <Avatar sx={{ width: 32, height: 32, fontSize: '0.8rem' }}>
                {player.name.split(' ').map(n => n[0]).join('')}
              </Avatar>
              <Box flex={1}>
                <Box display="flex" alignItems="center" gap={0.5}>
                  <Typography variant="body2" fontWeight="bold">
                    {player.name}
                  </Typography>
                  {player.offDaysHeavy && (
                    <Tooltip title="Off-Nights Heavy Schedule" arrow>
                      <NightsStayIcon sx={{ fontSize: 14, color: '#9C27B0' }} />
                    </Tooltip>
                  )}
                </Box>
                <Typography variant="caption" color="textSecondary">
                  {player.team} • {player.positions.join('/')} • {player.fantasyPoints.toFixed(1)} pts
                </Typography>
              </Box>
              <Chip
                label={`#${player.overallRank || '?'}`}
                size="small"
                variant="outlined"
              />
            </Box>
          </Box>
        )}
        sx={{ mb: 2 }}
      />

      {/* Selected Player Details */}
      {selectedPlayer && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
            <Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography variant="h6">
                  {selectedPlayer.name}
                </Typography>
                {selectedPlayer.offDaysHeavy && (
                  <Tooltip title="Off-Nights Heavy Schedule" arrow>
                    <NightsStayIcon sx={{ fontSize: 20, color: '#9C27B0' }} />
                  </Tooltip>
                )}
              </Box>
              <Box display="flex" gap={1} mt={1}>
                <Chip label={selectedPlayer.team} size="small" />
                {selectedPlayer.positions.map(pos => (
                  <Chip
                    key={pos}
                    label={pos}
                    size="small"
                    color={getPositionColor(pos) as any}
                    variant="outlined"
                  />
                ))}
                {selectedPlayer.adp && (
                  <Chip
                    label={`ADP: ${selectedPlayer.adp.toFixed(1)}`}
                    size="small"
                    variant="outlined"
                  />
                )}
              </Box>
            </Box>

            <Box display="flex" gap={1}>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleDraftPlayer(selectedPlayer, false)}
              >
                Mark Drafted
              </Button>
              {isMyPick && (
                <Button
                  variant="contained"
                  size="small"
                  color="primary"
                  onClick={() => handleDraftPlayer(selectedPlayer, true)}
                >
                  Draft to My Team
                </Button>
              )}
            </Box>
          </Box>

          {/* Player Stats Table */}
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>GP</TableCell>
                  <TableCell>G</TableCell>
                  <TableCell>A</TableCell>
                  <TableCell>PTS</TableCell>
                  <TableCell>PPP</TableCell>
                  <TableCell>SOG</TableCell>
                  <TableCell>Fantasy</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>{Math.round(selectedPlayer.gamesPlayed)}</TableCell>
                  <TableCell>{Math.round(selectedPlayer.goals)}</TableCell>
                  <TableCell>{Math.round(selectedPlayer.assists)}</TableCell>
                  <TableCell>{Math.round(selectedPlayer.points)}</TableCell>
                  <TableCell>{Math.round(selectedPlayer.powerPlayPoints)}</TableCell>
                  <TableCell>{Math.round(selectedPlayer.shotsOnGoal)}</TableCell>
                  <TableCell>
                    <strong>{selectedPlayer.fantasyPoints.toFixed(1)}</strong>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
};

export default PlayerSearch;