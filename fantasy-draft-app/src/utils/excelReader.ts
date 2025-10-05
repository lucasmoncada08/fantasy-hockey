/**
 * Excel Data Reader for Fantasy Hockey Projections
 * Reads The Athletic's fantasy hockey Excel file and converts to our Player types
 */

import * as XLSX from 'xlsx';
import { Player, Position, LeagueSettings } from '../types/Player';

export class ExcelDataReader {
  private workbook: XLSX.WorkBook | null = null;
  private playerData: any[] = [];

  async loadExcelFile(filePath: string): Promise<void> {
    try {
      const response = await fetch(filePath);
      const arrayBuffer = await response.arrayBuffer();
      this.workbook = XLSX.read(arrayBuffer, { type: 'array' });
      console.log('Excel file loaded successfully');
      console.log('Available sheets:', this.workbook.SheetNames);
    } catch (error) {
      console.error('Error loading Excel file:', error);
      throw error;
    }
  }

  extractPlayerData(): Player[] {
    if (!this.workbook) {
      throw new Error('Excel file not loaded');
    }

    // Look for "The List" sheet or similar
    const sheetName = this.findListSheet();
    if (!sheetName) {
      throw new Error('Could not find player list sheet');
    }

    const worksheet = this.workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    console.log('Raw data sample:', jsonData.slice(0, 5));

    // Find header row and extract data
    const players = this.parsePlayerRows(jsonData);
    console.log(`Extracted ${players.length} players`);

    return players;
  }

  private findListSheet(): string | null {
    if (!this.workbook) return null;

    // Look for common sheet names
    const possibleNames = ['The List', 'List', 'Players', 'Rankings', 'Draft Board'];

    for (const name of possibleNames) {
      if (this.workbook.SheetNames.includes(name)) {
        return name;
      }
    }

    // Look for any sheet containing "list" or "rank"
    return this.workbook.SheetNames.find(name =>
      name.toLowerCase().includes('list') ||
      name.toLowerCase().includes('rank')
    ) || null;
  }

  private parsePlayerRows(data: any[]): Player[] {
    const players: Player[] = [];

    // Find header row (look for "Name" or "Player")
    let headerRowIndex = -1;
    let columnMap: { [key: string]: number } = {};

    for (let i = 0; i < Math.min(10, data.length); i++) {
      const row = data[i];
      if (Array.isArray(row)) {
        const nameCol = row.findIndex(cell =>
          typeof cell === 'string' &&
          (cell.toLowerCase().includes('name') || cell.toLowerCase().includes('player'))
        );

        if (nameCol !== -1) {
          headerRowIndex = i;
          columnMap = this.createColumnMap(row);
          break;
        }
      }
    }

    if (headerRowIndex === -1) {
      throw new Error('Could not find header row');
    }

    console.log('Found header at row:', headerRowIndex);
    console.log('Column mapping:', columnMap);

    // Parse data rows
    for (let i = headerRowIndex + 1; i < data.length; i++) {
      const row = data[i];
      if (!Array.isArray(row) || !row[columnMap.name]) {
        continue;
      }

      try {
        const player = this.parsePlayerRow(row, columnMap);
        if (player) {
          players.push(player);
        }
      } catch (error) {
        console.warn(`Error parsing row ${i}:`, error);
      }
    }

    return players;
  }

  private createColumnMap(headerRow: any[]): { [key: string]: number } {
    const map: { [key: string]: number } = {};

    const columnMappings = {
      name: ['name', 'player'],
      team: ['team', 'tm'],
      position: ['pos', 'position', 'positions'],
      rank: ['rank', 'rk', 'overall rank'],
      fantasyPoints: ['fp', 'fantasy points', 'fpts', 'total'],
      vorp: ['vorp', 'value over replacement'],
      adp: ['adp', 'average draft position'],
      // Schedule indicators
      offDaysHeavy: ['off-nights heavy', 'off nights heavy', 'off-night heavy', 'off night heavy', 'off nights', 'off-nights'],
      easySchedule: ['easy schedule', 'easy sched']
    };

    headerRow.forEach((cell, index) => {
      if (typeof cell !== 'string') return;

      const cellLower = cell.toLowerCase().trim();

      for (const [key, variants] of Object.entries(columnMappings)) {
        if (variants.some(variant => cellLower === variant)) {
          map[key] = index;
          break;
        }
      }
    });

    return map;
  }

  private parsePlayerRow(row: any[], columnMap: { [key: string]: number }): Player | null {
    const name = row[columnMap.name]?.toString().trim();
    if (!name) return null;

    // Parse positions
    const positionStr = row[columnMap.position]?.toString() || '';
    const positions = this.parsePositions(positionStr);
    if (positions.length === 0) return null;

    const isGoalie = positions.includes('G');

    // For goalies, use different column indices
    // Skaters: GP=16, G=18, A=19, PTS=20, SOG=21, PPP=23, BLK=26, HIT=27, +/-=28, PIM=29
    // Goalies: GP=35, W=36, L=37, OTL=38, SO=39, SV=40, GA=41, SV%=42, GAA=43

    const player: Player = {
      id: this.generatePlayerId(name),
      name,
      team: row[columnMap.team]?.toString() || '',
      positions,

      // Stats - use appropriate columns based on player type
      gamesPlayed: this.parseNumber(row[isGoalie ? 35 : 16]) || (isGoalie ? 60 : 82),
      goals: this.parseNumber(row[18]) || 0,
      assists: this.parseNumber(row[19]) || 0,
      points: this.parseNumber(row[20]) || 0,
      plusMinus: this.parseNumber(row[28]) || 0,
      penaltyMinutes: this.parseNumber(row[29]) || 0,
      powerPlayPoints: this.parseNumber(row[23]) || 0,
      shotsOnGoal: this.parseNumber(row[21]) || 0,
      hits: this.parseNumber(row[27]) || 0,
      blocks: this.parseNumber(row[26]) || 0,

      // Calculated values
      fantasyPoints: this.parseNumber(row[columnMap.fantasyPoints]) || 0,
      valueOverReplacement: this.parseNumber(row[columnMap.vorp]) || 0,
      positionRank: 0, // Will be calculated later
      overallRank: this.parseNumber(row[columnMap.rank]) || 0,

      // ADP
      adp: this.parseNumber(row[columnMap.adp]),

      // Schedule indicators - check for 'Y', 'Yes', or checkbox mark
      offDaysHeavy: this.parseBooleanIndicator(row[columnMap.offDaysHeavy]),
      easySchedule: this.parseBooleanIndicator(row[columnMap.easySchedule]),

      // Draft status
      isDrafted: false
    };

    // Add goalie-specific stats if it's a goalie
    if (isGoalie) {
      (player as any).wins = this.parseNumber(row[36]) || 0;
      (player as any).losses = this.parseNumber(row[37]) || 0;
      (player as any).overtimeLosses = this.parseNumber(row[38]) || 0;
      (player as any).saves = this.parseNumber(row[40]) || 0;
      (player as any).goalsAgainst = this.parseNumber(row[41]) || 0;
      (player as any).shutouts = this.parseNumber(row[39]) || 0;
      (player as any).savePercentage = this.parseNumber(row[42]) || 0;
      (player as any).goalsAgainstAverage = this.parseNumber(row[43]) || 0;
      (player as any).gamesStarted = this.parseNumber(row[35]) || 0;
    }

    return player;
  }

  private parsePositions(positionStr: string): Position[] {
    const positions: Position[] = [];
    const str = positionStr.toUpperCase();

    if (str.includes('C')) positions.push('C');
    if (str.includes('LW')) positions.push('LW');
    if (str.includes('RW')) positions.push('RW');
    if (str.includes('D') && !str.includes('LW') && !str.includes('RW')) positions.push('D');
    if (str.includes('G')) positions.push('G');

    return positions;
  }

  private parseNumber(value: any): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const num = parseFloat(value.toString());
    return isNaN(num) ? undefined : num;
  }

  private parseBooleanIndicator(value: any): boolean {
    if (value === null || value === undefined || value === '') return false;
    const str = value.toString().toLowerCase().trim();
    // Check for common boolean indicators: Y, Yes, X, checkbox, TRUE
    return str === 'y' || str === 'yes' || str === 'x' || str === '✓' ||
           str === 'true' || str === '1' || str === 'v';
  }

  private generatePlayerId(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  // Calculate fantasy points based on league scoring
  recalculateFantasyPoints(players: Player[], settings: LeagueSettings): Player[] {
    return players.map(player => {
      const fantasyPoints =
        (player.goals * settings.goals) +
        (player.assists * settings.assists) +
        (player.powerPlayPoints * settings.powerPlayPoints) +
        (player.shotsOnGoal * settings.shotsOnGoal) +
        ((player.hits || 0) * settings.hits) +
        ((player.blocks || 0) * settings.blocks);

      return {
        ...player,
        fantasyPoints
      };
    });
  }
}

export const excelReader = new ExcelDataReader();