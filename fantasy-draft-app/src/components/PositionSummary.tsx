/**
 * Position Summary Component
 * Shows position needs and priorities
 */

import React from 'react';
import {
  Paper,
  Typography,
  Box,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import {
  SportsHockey as ForwardIcon,
  Security as DefenseIcon,
  Sports as GoalieIcon
} from '@mui/icons-material';
import { PositionNeed } from '../types/Player';

interface PositionSummaryProps {
  positionNeeds: PositionNeed[];
}

const PositionSummary: React.FC<PositionSummaryProps> = ({ positionNeeds }) => {
  const getPositionIcon = (position: string) => {
    switch (position) {
      case 'G':
        return <GoalieIcon />;
      case 'D':
        return <DefenseIcon />;
      default:
        return <ForwardIcon />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'error';
      case 'MEDIUM':
        return 'warning';
      case 'LOW':
        return 'success';
      default:
        return 'default';
    }
  };

  const getProgressValue = (filled: number, needed: number) => {
    return Math.min((filled / needed) * 100, 100);
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Position Needs
      </Typography>

      <List dense>
        {positionNeeds.map((need) => (
          <ListItem key={need.position} sx={{ px: 0 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              {getPositionIcon(need.position)}
            </ListItemIcon>
            <ListItemText
              primary={
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" fontWeight="bold">
                    {need.position}
                  </Typography>
                  <Typography variant="caption">
                    {need.filled}/{need.needed}
                  </Typography>
                </Box>
              }
              secondary={
                <Box>
                  <LinearProgress
                    variant="determinate"
                    value={getProgressValue(need.filled, need.needed)}
                    sx={{ height: 6, borderRadius: 3, mb: 0.5 }}
                    color={need.filled >= need.needed ? 'success' : 'primary'}
                  />
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Chip
                      label={need.priority}
                      size="small"
                      color={getPriorityColor(need.priority) as any}
                      variant="outlined"
                    />
                    {need.filled >= need.needed && (
                      <Chip
                        label="Complete"
                        size="small"
                        color="success"
                        variant="filled"
                      />
                    )}
                  </Box>
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>

      {/* Overall Progress */}
      <Box mt={2} pt={2} borderTop="1px solid #e0e0e0">
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Total Roster Progress
        </Typography>
        <LinearProgress
          variant="determinate"
          value={
            (positionNeeds.reduce((sum, need) => sum + need.filled, 0) /
              positionNeeds.reduce((sum, need) => sum + need.needed, 0)) * 100
          }
          sx={{ height: 8, borderRadius: 4 }}
        />
        <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
          {positionNeeds.reduce((sum, need) => sum + need.filled, 0)} /{' '}
          {positionNeeds.reduce((sum, need) => sum + need.needed, 0)} positions filled
        </Typography>
      </Box>
    </Paper>
  );
};

export default PositionSummary;