/**
 * Players Table Component
 * Shows all available players in a tabular format for easy comparison
 */

import React, { useState, useMemo } from 'react';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
  Box,
  Chip,
  IconButton,
  TextField,
  InputAdornment,
  Tooltip
} from '@mui/material';
import { Add as AddIcon, Search as SearchIcon, NightsStay as NightsStayIcon } from '@mui/icons-material';
import { Player } from '../types/Player';
import { PlayerAnalytics, formatVORP, formatScarcityIndex, getVORPTier } from '../utils/playerAnalytics';

interface PlayersTableProps {
  players: Player[];
  playerAnalytics: Map<string, PlayerAnalytics>;
  onPlayerDrafted: (player: Player, isMyPick?: boolean) => void;
  isMyPick: boolean;
}

type OrderBy = keyof Player;
type Order = 'asc' | 'desc';

const PlayersTable: React.FC<PlayersTableProps> = ({
  players,
  playerAnalytics,
  onPlayerDrafted,
  isMyPick
}) => {
  const [order, setOrder] = useState<Order>('desc');
  const [orderBy, setOrderBy] = useState<OrderBy>('fantasyPoints');
  const [searchTerm, setSearchTerm] = useState('');

  // Filter and sort players
  const sortedPlayers = useMemo(() => {
    let filtered = players.filter(player =>
      player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      player.team.toLowerCase().includes(searchTerm.toLowerCase()) ||
      player.positions.some(pos => pos.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return filtered.sort((a, b) => {
      const aVal = a[orderBy];
      const bVal = b[orderBy];

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return order === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }

      const aNum = Number(aVal) || 0;
      const bNum = Number(bVal) || 0;
      return order === 'asc' ? aNum - bNum : bNum - aNum;
    });
  }, [players, order, orderBy, searchTerm]);

  const handleRequestSort = (property: OrderBy) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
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

  const isGoalie = (player: Player) => player.positions.includes('G');

  const SortableTableCell: React.FC<{
    property: OrderBy;
    children: React.ReactNode;
    align?: 'left' | 'right' | 'center';
  }> = ({ property, children, align = 'left' }) => (
    <TableCell align={align}>
      <TableSortLabel
        active={orderBy === property}
        direction={orderBy === property ? order : 'asc'}
        onClick={() => handleRequestSort(property)}
      >
        {children}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <Paper sx={{ p: 2 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Box>
          <Typography variant="h6">
            Available Players ({sortedPlayers.length})
          </Typography>
          <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
            <NightsStayIcon sx={{ fontSize: 14, color: '#9C27B0' }} />
            <Typography variant="caption" color="textSecondary">
              = Off-Nights Heavy Schedule
            </Typography>
          </Box>
        </Box>
        <TextField
          size="small"
          placeholder="Search players..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 250 }}
        />
      </Box>

      <TableContainer sx={{ maxHeight: 600 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <SortableTableCell property="overallRank">#</SortableTableCell>
              <SortableTableCell property="name">Name</SortableTableCell>
              <SortableTableCell property="team">Team</SortableTableCell>
              <TableCell>Pos</TableCell>
              <SortableTableCell property="fantasyPoints" align="right">Fantasy Pts</SortableTableCell>
              <TableCell align="right">VORP</TableCell>
              <TableCell align="right">SI</TableCell>
              <SortableTableCell property="gamesPlayed" align="right">GP</SortableTableCell>
              {/* Skater Stats */}
              <SortableTableCell property="goals" align="right">G</SortableTableCell>
              <SortableTableCell property="assists" align="right">A</SortableTableCell>
              <SortableTableCell property="points" align="right">PTS</SortableTableCell>
              <SortableTableCell property="powerPlayPoints" align="right">PPP</SortableTableCell>
              <SortableTableCell property="shotsOnGoal" align="right">SOG</SortableTableCell>
              <TableCell align="right">HIT</TableCell>
              <TableCell align="right">BLK</TableCell>
              <SortableTableCell property="plusMinus" align="right">+/-</SortableTableCell>
              <SortableTableCell property="penaltyMinutes" align="right">PIM</SortableTableCell>
              {/* Goalie Stats */}
              <TableCell align="right">W</TableCell>
              <TableCell align="right">L</TableCell>
              <TableCell align="right">SV</TableCell>
              <TableCell align="right">GA</TableCell>
              <TableCell align="right">SHO</TableCell>
              <TableCell align="right">SV%</TableCell>
              <TableCell align="right">GAA</TableCell>
              <SortableTableCell property="adp" align="right">ADP</SortableTableCell>
              <TableCell align="center">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedPlayers.slice(0, 100).map((player) => {
              const playerIsGoalie = isGoalie(player);
              const goaliePlayer = playerIsGoalie ? (player as any) : null;

              return (
                <TableRow key={player.id} hover>
                  <TableCell>{player.overallRank || '-'}</TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="body2" fontWeight="medium">
                        {player.name}
                      </Typography>
                      {player.offDaysHeavy && (
                        <Tooltip title="Off-Nights Heavy Schedule" arrow>
                          <NightsStayIcon sx={{ fontSize: 16, color: '#9C27B0' }} />
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>{player.team}</TableCell>
                  <TableCell>
                    <Box display="flex" gap={0.5}>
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
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight="bold">
                      {player.fantasyPoints.toFixed(1)}
                    </Typography>
                  </TableCell>

                  {/* VORP and Scarcity Index */}
                  <TableCell align="right">
                    {(() => {
                      const analytics = playerAnalytics.get(player.id);
                      if (!analytics) return '-';
                      const tier = getVORPTier(analytics.vorp);
                      return (
                        <Typography
                          variant="body2"
                          sx={{
                            color: tier.color,
                            fontWeight: analytics.vorp > 0 ? 'bold' : 'normal'
                          }}
                        >
                          {formatVORP(analytics.vorp)}
                        </Typography>
                      );
                    })()}
                  </TableCell>
                  <TableCell align="right">
                    {(() => {
                      const analytics = playerAnalytics.get(player.id);
                      if (!analytics) return '-';
                      return (
                        <Typography
                          variant="body2"
                          sx={{
                            color: analytics.scarcityIndex > 0 ? '#4CAF50' : '#F44336',
                            fontWeight: Math.abs(analytics.scarcityIndex) > 20 ? 'bold' : 'normal'
                          }}
                        >
                          {formatScarcityIndex(analytics.scarcityIndex)}
                        </Typography>
                      );
                    })()}
                  </TableCell>

                  <TableCell align="right">{Math.round(player.gamesPlayed)}</TableCell>

                  {/* Skater Stats */}
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.goals)}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.assists)}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.points)}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.powerPlayPoints)}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.shotsOnGoal)}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : (player.hits ? Math.round(player.hits) : '0')}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : (player.blocks ? Math.round(player.blocks) : '0')}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : (player.plusMinus >= 0 ? `+${player.plusMinus.toFixed(1)}` : player.plusMinus.toFixed(1))}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie ? '-' : Math.round(player.penaltyMinutes)}
                  </TableCell>

                  {/* Goalie Stats */}
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? Math.round(goaliePlayer.wins) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? Math.round(goaliePlayer.losses) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? Math.round(goaliePlayer.saves) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? Math.round(goaliePlayer.goalsAgainst) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? Math.round(goaliePlayer.shutouts) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? goaliePlayer.savePercentage.toFixed(3) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {playerIsGoalie && goaliePlayer ? goaliePlayer.goalsAgainstAverage.toFixed(2) : '-'}
                  </TableCell>

                  <TableCell align="right">
                    {player.adp ? player.adp.toFixed(1) : '-'}
                  </TableCell>

                  <TableCell align="center">
                    <IconButton
                      size="small"
                      onClick={() => onPlayerDrafted(player, isMyPick)}
                      color={isMyPick ? "primary" : "default"}
                      title={isMyPick ? "Draft to my team" : "Mark as drafted"}
                    >
                      <AddIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {sortedPlayers.length > 100 && (
        <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
          Showing top 100 players. Use search to filter more specifically.
        </Typography>
      )}
    </Paper>
  );
};

export default PlayersTable;