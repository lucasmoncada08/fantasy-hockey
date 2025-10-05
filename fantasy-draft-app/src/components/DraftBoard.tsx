/**
 * Main Draft Board Component
 * Displays available players, position needs, and draft recommendations
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Chip,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Button
} from '@mui/material';
import { Undo as UndoIcon } from '@mui/icons-material';
import { Player, DraftState, PositionNeed } from '../types/Player';
import { excelReader } from '../utils/excelReader';
import { LEAGUE_SETTINGS, MY_DRAFT_PICKS, TOTAL_DRAFT_PICKS } from '../config/leagueSettings';
import { calculateVORP, PlayerAnalytics } from '../utils/playerAnalytics';
import PlayerSearch from './PlayerSearch';
import PositionSummary from './PositionSummary';
import PlayerRecommendations from './PlayerRecommendations';
import DraftTracker from './DraftTracker';
import PlayersTable from './PlayersTable';

const DraftBoard: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [playerAnalytics, setPlayerAnalytics] = useState<Map<string, PlayerAnalytics>>(new Map());
  const [draftState, setDraftState] = useState<DraftState>({
    currentPick: 1,
    currentTeam: 1,
    myTeam: 4, // Our pick position
    myPicks: MY_DRAFT_PICKS,
    draftedPlayers: [],
    myRoster: []
  });

  // Load Excel data on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        await excelReader.loadExcelFile('/2025-26-Fantasy-Projections-Yahoo-2.xlsx');
        const extractedPlayers = excelReader.extractPlayerData();

        // Recalculate fantasy points with our league scoring
        const adjustedPlayers = excelReader.recalculateFantasyPoints(extractedPlayers, LEAGUE_SETTINGS);

        // Sort by fantasy points
        const sortedPlayers = adjustedPlayers.sort((a, b) => b.fantasyPoints - a.fantasyPoints);

        setPlayers(sortedPlayers);
        console.log(`Loaded ${sortedPlayers.length} players`);

        // Calculate initial analytics
        const analytics = calculateVORP(sortedPlayers);
        setPlayerAnalytics(analytics);
        console.log(`Calculated analytics for ${analytics.size} players`);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load player data. Please check the Excel file.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Calculate available players (not drafted)
  const availablePlayers = useMemo(() => {
    return players.filter(player => !player.isDrafted);
  }, [players]);

  // Recalculate analytics when available players change (due to drafting)
  useEffect(() => {
    if (availablePlayers.length > 0) {
      const analytics = calculateVORP(availablePlayers);
      setPlayerAnalytics(analytics);
      console.log(`Recalculated analytics for ${analytics.size} available players`);
    }
  }, [availablePlayers]);

  // Calculate position needs
  const positionNeeds = useMemo((): PositionNeed[] => {
    const requirements = LEAGUE_SETTINGS.positionRequirements;
    const myRoster = draftState.myRoster;

    const filled = {
      C: myRoster.filter(p => p.positions.includes('C')).length,
      LW: myRoster.filter(p => p.positions.includes('LW')).length,
      RW: myRoster.filter(p => p.positions.includes('RW')).length,
      D: myRoster.filter(p => p.positions.includes('D')).length,
      G: myRoster.filter(p => p.positions.includes('G')).length,
    };

    // Total required spots before utility/bench
    const requiredTotal = requirements.centers + requirements.leftWingers +
                         requirements.rightWingers + requirements.defensemen + requirements.goalies;

    // Allow overflow for utility and bench (total = 17 spots)
    const totalRosterSpots = requiredTotal + requirements.utility + requirements.bench;

    const needs: PositionNeed[] = [
      {
        position: 'C',
        needed: requirements.centers,
        filled: filled.C,
        priority: filled.C < requirements.centers ? 'HIGH' : (myRoster.length < totalRosterSpots ? 'MEDIUM' : 'LOW')
      },
      {
        position: 'LW',
        needed: requirements.leftWingers,
        filled: filled.LW,
        priority: filled.LW < requirements.leftWingers ? 'HIGH' : (myRoster.length < totalRosterSpots ? 'MEDIUM' : 'LOW')
      },
      {
        position: 'RW',
        needed: requirements.rightWingers,
        filled: filled.RW,
        priority: filled.RW < requirements.rightWingers ? 'HIGH' : (myRoster.length < totalRosterSpots ? 'MEDIUM' : 'LOW')
      },
      {
        position: 'D',
        needed: requirements.defensemen,
        filled: filled.D,
        priority: filled.D < requirements.defensemen ? 'HIGH' : (myRoster.length < totalRosterSpots ? 'MEDIUM' : 'LOW')
      },
      {
        position: 'G',
        needed: requirements.goalies,
        filled: filled.G,
        priority: filled.G < requirements.goalies ? 'HIGH' : (myRoster.length < totalRosterSpots ? 'MEDIUM' : 'LOW')
      }
    ];

    return needs;
  }, [draftState.myRoster]);

  // Check if it's my pick
  const isMyPick = useMemo(() => {
    return draftState.myPicks.includes(draftState.currentPick);
  }, [draftState.currentPick, draftState.myPicks]);

  // Check if draft is complete
  const isDraftComplete = useMemo(() => {
    return draftState.currentPick > TOTAL_DRAFT_PICKS;
  }, [draftState.currentPick]);

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Handle player drafted
  const handlePlayerDrafted = (player: Player, isMyPick: boolean = false) => {
    const updatedPlayers = players.map(p =>
      p.id === player.id
        ? { ...p, isDrafted: true, draftPosition: draftState.currentPick }
        : p
    );

    setPlayers(updatedPlayers);

    setDraftState(prev => ({
      ...prev,
      currentPick: prev.currentPick + 1,
      currentTeam: prev.currentTeam === LEAGUE_SETTINGS.teams ? 1 : prev.currentTeam + 1,
      draftedPlayers: [...prev.draftedPlayers, { ...player, isDrafted: true, draftPosition: prev.currentPick }],
      myRoster: isMyPick ? [...prev.myRoster, player] : prev.myRoster
    }));
  };

  // Handle undo last draft pick
  const handleUndoLastPick = () => {
    if (draftState.draftedPlayers.length === 0) {
      return; // Nothing to undo
    }

    const lastDraftedPlayer = draftState.draftedPlayers[draftState.draftedPlayers.length - 1];

    // Check if this was a pick for my roster
    const wasMyPick = draftState.myRoster.some(p => p.id === lastDraftedPlayer.id);

    // Undraft the player
    const updatedPlayers = players.map(p =>
      p.id === lastDraftedPlayer.id
        ? { ...p, isDrafted: false, draftPosition: undefined }
        : p
    );

    setPlayers(updatedPlayers);

    setDraftState(prev => ({
      ...prev,
      currentPick: prev.currentPick - 1,
      currentTeam: prev.currentTeam === 1 ? LEAGUE_SETTINGS.teams : prev.currentTeam - 1,
      draftedPlayers: prev.draftedPlayers.slice(0, -1),
      myRoster: wasMyPick ? prev.myRoster.filter(p => p.id !== lastDraftedPlayer.id) : prev.myRoster
    }));
  };

  if (loading) {
    return (
      <Container>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress />
          <Typography variant="h6" sx={{ ml: 2 }}>
            Loading player data...
          </Typography>
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      {/* Header */}
      <Box mb={3}>
        <Typography variant="h4" component="h1" gutterBottom>
          Fantasy Hockey Draft Board
        </Typography>
        <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
          <Chip
            label={`Pick ${draftState.currentPick} / ${TOTAL_DRAFT_PICKS}`}
            color="primary"
            variant={isMyPick ? "filled" : "outlined"}
          />
          <Chip
            label={`Team ${draftState.currentTeam}`}
            color="secondary"
          />
          {isDraftComplete && (
            <Chip
              label="DRAFT COMPLETE!"
              color="success"
              variant="filled"
            />
          )}
          {isMyPick && !isDraftComplete && (
            <Chip
              label="YOUR PICK!"
              color="success"
              variant="filled"
            />
          )}
          <Button
            variant="outlined"
            color="warning"
            startIcon={<UndoIcon />}
            onClick={handleUndoLastPick}
            disabled={draftState.draftedPlayers.length === 0}
            size="small"
          >
            Undo Last Pick
          </Button>
        </Box>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="draft view tabs">
          <Tab label="Draft Assistant" />
          <Tab label="Available Players" />
        </Tabs>
      </Box>

      {/* Tab Panel 0 - Draft Assistant */}
      {tabValue === 0 && (
        <Box
          sx={{
            display: 'flex',
            gap: 3,
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'flex-start'
          }}
        >
          {/* Left Column - Position Summary & Draft Tracker */}
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 25%' } }}>
            <PositionSummary positionNeeds={positionNeeds} />
            <Box mt={2}>
              <DraftTracker
                draftState={draftState}
                myPicks={MY_DRAFT_PICKS}
              />
            </Box>
          </Box>

          {/* Middle Column - Player Search & Recommendations */}
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 50%' } }}>
            <Paper sx={{ p: 2, mb: 2 }}>
              <PlayerSearch
                players={availablePlayers}
                onPlayerDrafted={handlePlayerDrafted}
                isMyPick={isMyPick}
              />
            </Paper>

            <PlayerRecommendations
              availablePlayers={availablePlayers}
              positionNeeds={positionNeeds}
              playerAnalytics={playerAnalytics}
              isMyPick={isMyPick}
              onPlayerDrafted={handlePlayerDrafted}
            />
          </Box>

          {/* Right Column - Additional Info */}
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 25%' } }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Quick Stats
              </Typography>
              <Typography variant="body2">
                Available Players: {availablePlayers.length}
              </Typography>
              <Typography variant="body2">
                Players Drafted: {draftState.draftedPlayers.length}
              </Typography>
              <Typography variant="body2">
                My Roster: {draftState.myRoster.length}
              </Typography>
            </Paper>
          </Box>
        </Box>
      )}

      {/* Tab Panel 1 - Available Players Table */}
      {tabValue === 1 && (
        <PlayersTable
          players={availablePlayers}
          playerAnalytics={playerAnalytics}
          onPlayerDrafted={handlePlayerDrafted}
          isMyPick={isMyPick}
        />
      )}
    </Container>
  );
};

export default DraftBoard;