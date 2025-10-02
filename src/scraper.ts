import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import type { Player, PlayerStats, GoalieStats, ScrapingResult } from './types.js';
import fs from 'fs';

export class ESPNHockeyScraper {
  private baseUrl = 'https://fantasy.espn.com/hockey/players/projections?leagueFormatId=2';
  private browser: puppeteer.Browser | null = null;
  private page: puppeteer.Page | null = null;

  async initialize(): Promise<void> {
    this.browser = await puppeteer.launch({
      headless: false, // Set to true for production
      defaultViewport: { width: 1920, height: 1080 }
    });
    this.page = await this.browser.newPage();

    // Set user agent to avoid detection
    await this.page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
  }

  async navigateToFirstPage(position?: string): Promise<void> {
    if (!this.page) throw new Error('Scraper not initialized');

    console.log(`Navigating to first page: ${this.baseUrl}`);
    await this.page.goto(this.baseUrl, { waitUntil: 'networkidle2' });

    // Wait for content to load
    try {
      await this.page.waitForSelector('.Table', { timeout: 15000 });
    } catch (error) {
      console.log('Trying alternative selector...');
      await this.page.screenshot({ path: 'debug-page.png', fullPage: true });
      console.log('Screenshot saved as debug-page.png');
      throw error;
    }

    // Apply position filter if specified
    if (position && position !== 'All Players') {
      await this.setPositionFilter(position);
    }
  }

  async setPositionFilter(position: string): Promise<void> {
    if (!this.page) throw new Error('Scraper not initialized');

    console.log(`Setting position filter to: ${position}`);

    try {
      // Find and click the position filter dropdown
      const positionFilterClicked = await this.page.evaluate((targetPosition) => {
        // Look for the position filter dropdown
        const filterSlotIds = document.querySelector('.filter.filterSlotIds');
        if (!filterSlotIds) return false;

        // Find the specific position button/link
        const positionElements = Array.from(filterSlotIds.querySelectorAll('*'));
        const positionElement = positionElements.find(el => {
          const text = el.textContent?.trim();
          return text === targetPosition;
        });

        if (positionElement && positionElement instanceof HTMLElement) {
          positionElement.click();
          return true;
        }

        return false;
      }, position);

      if (positionFilterClicked) {
        console.log(`Successfully clicked position filter: ${position}`);

        // Wait for the content to reload with the filter applied
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Wait for tables to reload
        await this.page.waitForSelector('.Table', { timeout: 10000 });

        console.log(`Position filter applied successfully`);
      } else {
        console.log(`Could not find position filter for: ${position}`);
      }
    } catch (error) {
      console.error('Error setting position filter:', error);
    }
  }

  async extractPlayersFromCurrentPage(): Promise<Player[]> {
    if (!this.page) throw new Error('Scraper not initialized');

    const content = await this.page.content();
    const $ = cheerio.load(content);
    const players: Player[] = [];

    // Find all tables - players are split across pairs of tables
    const tables = $('.Table');

    for (let i = 0; i < tables.length; i += 2) {
      try {
        const playerTable = tables.eq(i);
        const statsTable = tables.eq(i + 1);

        if (!playerTable.length || !statsTable.length) continue;

        // Extract player info from first table
        const playerRows = playerTable.find('tr');
        if (playerRows.length < 2) continue;

        const playerDataRow = playerRows.eq(1);
        const playerCells = playerDataRow.find('td');
        if (playerCells.length < 2) continue;

        const rank = parseInt(playerCells.eq(0).text().trim()) || (i / 2) + 1;
        const playerInfo = playerCells.eq(1).text().trim();

        // Extract name, team, position
        const { name, team, position } = this.parsePlayerInfo(playerInfo);
        if (!name) continue;

        // Extract stats from second table
        const statsRows = statsTable.find('tr');
        if (statsRows.length < 3) continue;

        // Get 2026 projections (row 2, index starts at 0)
        const projectionRow = statsRows.eq(2);
        const projectionCells = projectionRow.find('td');
        if (projectionCells.length < 10) continue;

        // Extract 2026 projections
        const year2026Projections = this.extractProjectionStats(projectionCells, position);

        // Fantasy points from last column
        const fantasyPoints = this.parseNumber(projectionCells.eq(projectionCells.length - 1).get(0));

        const player: Player = {
          rank,
          name,
          team,
          position,
          year2026Projections,
          fantasyPoints
        };

        players.push(player);
        console.log(`Extracted: ${rank}. ${name} (${team} - ${position}) - ${fantasyPoints} pts`);

      } catch (error) {
        console.error('Error extracting player:', error);
      }
    }

    return players;
  }

  private parsePlayerInfo(playerInfo: string): { name: string; team: string; position: string } {
    // Parse text like "Nathan MacKinnonAvalancheF" or "Victor HedmanLightningDDay-To-Day"

    // Handle injury status first (Day-To-Day, Out, etc.)
    let cleanInfo = playerInfo.replace(/Day-To-Day$/, '').replace(/Out$/, '').replace(/Injured$/, '');

    // Common team names/abbreviations to split on
    const teamPatterns = [
      'Avalanche', 'Jets', 'Oilers', 'Flames', 'Canucks', 'Maple Leafs', 'Senators', 'Canadiens',
      'Rangers', 'Islanders', 'Devils', 'Flyers', 'Penguins', 'Capitals', 'Hurricanes', 'Panthers',
      'Lightning', 'Blue Jackets', 'Red Wings', 'Predators', 'Blues', 'Wild', 'Blackhawks',
      'Stars', 'Kraken', 'Golden Knights', 'Sharks', 'Kings', 'Ducks', 'Coyotes', 'Bruins', 'Sabres',
      'Mammoth' // Add Utah Mammoth
    ];

    // Try to find team name and split
    for (const teamName of teamPatterns) {
      const index = cleanInfo.indexOf(teamName);
      if (index > 0) {
        const name = cleanInfo.substring(0, index).trim();
        const rest = cleanInfo.substring(index + teamName.length);
        // Look for position (F, D, G) in the remaining text
        const positionMatch = rest.match(/([FDG])/);
        const position = positionMatch?.[1] || 'F';
        return { name, team: teamName, position };
      }
    }

    // Fallback parsing for cases like "Clayton KellerMammothF"
    // Look for position at the end
    const positionMatch = cleanInfo.match(/([FDG])$/);
    if (positionMatch) {
      const position = positionMatch[1];
      const nameTeam = cleanInfo.slice(0, -1); // Remove position

      // Try to split on known patterns
      // For "Clayton KellerMammoth" -> name: "Clayton Keller", team: "Mammoth"
      const specialCases = [
        { pattern: /^(.+?)(Mammoth)$/, team: 'Mammoth' },
        { pattern: /^(.+?)(Lightning)$/, team: 'Lightning' },
        { pattern: /^(.+?)(Avalanche)$/, team: 'Avalanche' }
      ];

      for (const { pattern, team } of specialCases) {
        const match = nameTeam.match(pattern);
        if (match?.[1]) {
          const name = match[1].trim();
          return { name, team: team as string, position: position as string };
        }
      }

      // General fallback: split on capital letters
      const match = nameTeam.match(/^(.+?)([A-Z][a-z]+.*?)$/);
      if (match?.[1] && match?.[2]) {
        const name = match[1].trim();
        const teamName = match[2].trim();
        return { name, team: teamName, position: position as string };
      }
    }

    return { name: cleanInfo, team: 'UNK', position: 'F' };
  }

  private extractProjectionStats(projectionCells: cheerio.Cheerio<any>, position: string): PlayerStats | GoalieStats {
    // From debug: [label, GP, G, A, PTS, +/-, PIM, PPP, ATOI, SOG, Fantasy Points]
    const cells = projectionCells.toArray();

    if (position === 'G') {
      // For goalies, interpret differently
      return {
        gamesStarted: this.parseNumber(cells[1]), // GP
        wins: this.parseNumber(cells[2]), // G column as wins
        losses: this.parseNumber(cells[3]), // A column as losses
        shutouts: this.parseNumber(cells[7]), // PPP column as shutouts
        minutes: this.parseNumber(cells[1]) * 60, // GP * 60 as rough minutes
        overtimeLosses: 0,
        goalsAgainstAverage: this.parseNumber(cells[4]) / 100, // PTS as GAA * 100
        savePercentage: this.parseNumber(cells[9]) / 1000 // SOG as save % * 1000
      } as GoalieStats;
    } else {
      // Skater stats: [label, GP, G, A, PTS, +/-, PIM, PPP, ATOI, SOG, Fantasy Points]
      return {
        gamesPlayed: this.parseNumber(cells[1]),
        goals: this.parseNumber(cells[2]),
        assists: this.parseNumber(cells[3]),
        points: this.parseNumber(cells[4]),
        plusMinus: this.parseNumber(cells[5]),
        penaltyMinutes: this.parseNumber(cells[6]),
        powerPlayPoints: this.parseNumber(cells[7]),
        averageTimeOnIce: cells[8] ? cheerio.load(cells[8]).text().trim() || undefined : undefined,
        shotsOnGoal: this.parseNumber(cells[9])
      } as PlayerStats;
    }
  }

  private parseNumber(element: any): number {
    if (!element) return 0;
    const text = cheerio.load(element).text().trim();
    const num = parseFloat(text);
    return isNaN(num) ? 0 : num;
  }

  async hasNextPage(): Promise<boolean> {
    if (!this.page) return false;

    try {
      // Check for any next page indicators
      const hasNext = await this.page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, a'));

        // Look for numbered pagination buttons (2, 3, 4, etc.)
        const hasNumberedPages = buttons.some(btn => {
          const text = (btn as Element).textContent?.trim();
          return text && /^\d+$/.test(text) && parseInt(text) > 1;
        });

        if (hasNumberedPages) return true;

        // Look for next/arrow buttons
        const hasNextButton = buttons.some(btn => {
          const text = (btn as Element).textContent?.trim();
          return text === '>' || text === 'Next' || text?.includes('next');
        });

        return hasNextButton;
      });

      return hasNext;
    } catch (error) {
      console.error('Error checking for next page:', error);
      return false;
    }
  }

  async goToNextPage(): Promise<boolean> {
    if (!this.page) return false;

    try {
      console.log('Looking for next page button...');

      // Get the current first player name to detect when content changes
      const currentFirstPlayer = await this.page.evaluate(() => {
        // Find the first table that contains player data
        const tables = Array.from(document.querySelectorAll('.Table'));

        // Look for a table with player info (should have 2 rows)
        for (const table of tables) {
          const rows = table.querySelectorAll('tr');
          if (rows.length === 2 && rows[1]) {
            const playerRow = rows[1];
            const cells = playerRow.querySelectorAll('td');
            if (cells.length >= 2 && cells[1]) {
              const playerInfo = cells[1].textContent?.trim() || '';
              if (playerInfo && !playerInfo.includes('STATISTICS') && !playerInfo.includes('PROJECTIONS')) {
                return playerInfo;
              }
            }
          }
        }
        return '';
      });

      // Find and click next page button using ESPN's specific pagination structure
      const clicked = await this.page.evaluate(() => {
        // Get current page number first
        const currentPageElement = document.querySelector('.Pagination__list__item--active');
        const currentPageText = currentPageElement?.textContent?.trim();
        const currentPageNum = currentPageText ? parseInt(currentPageText) : 1;
        const nextPageNum = currentPageNum + 1;

        console.log(`Current page: ${currentPageNum}, looking for page: ${nextPageNum}`);

        // First priority: try to find the specific numbered page link
        const pageLinks = Array.from(document.querySelectorAll('.Pagination__list__item__link'));
        const nextPageLink = pageLinks.find(link => {
          const text = (link as Element).textContent?.trim();
          return text && parseInt(text) === nextPageNum;
        });

        if (nextPageLink) {
          console.log(`Found numbered page link for ${nextPageNum}, clicking it`);
          (nextPageLink as HTMLElement).click();
          return `clicked_page_${nextPageNum}`;
        }

        // Second priority: try the next button if it's not disabled
        const nextButton = document.querySelector('.Pagination__Button--next');
        if (nextButton && !nextButton.classList.contains('Button--disabled')) {
          console.log('Clicking next button');
          (nextButton as HTMLElement).click();
          return 'clicked_next_button';
        }

        // Fallback: look for any numbered button higher than current
        const buttons = Array.from(document.querySelectorAll('button, a'));
        const pageButtons = buttons.filter(btn => {
          const text = (btn as Element).textContent?.trim();
          return text && /^\d+$/.test(text) && parseInt(text) === nextPageNum;
        });

        if (pageButtons.length > 0) {
          console.log(`Found fallback page button for ${nextPageNum}`);
          const nextButton = pageButtons[0] as HTMLElement;
          nextButton.click();
          return `clicked_fallback_${nextPageNum}`;
        }

        console.log('No pagination buttons found');
        return false;
      });

      if (clicked) {
        console.log(`Successfully clicked next page button: ${clicked}`);

        // Add a small delay to allow for AJAX loading to start
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Wait for content to change and add debugging
        console.log(`Original first player: "${currentFirstPlayer}"`);

        try {
          await this.page.waitForFunction((originalFirstPlayer) => {
            // Use the same logic as above to find the first player
            const tables = Array.from(document.querySelectorAll('.Table'));

            for (const table of tables) {
              const rows = table.querySelectorAll('tr');
              if (rows.length === 2 && rows[1]) {
                const playerRow = rows[1];
                const cells = playerRow.querySelectorAll('td');
                if (cells.length >= 2 && cells[1]) {
                  const playerInfo = cells[1].textContent?.trim() || '';
                  if (playerInfo && !playerInfo.includes('STATISTICS') && !playerInfo.includes('PROJECTIONS')) {
                    // Debug: log what we're seeing
                    if (window.console) {
                      window.console.log(`Waiting for content change. Original: "${originalFirstPlayer}", Current: "${playerInfo}"`);
                    }
                    return playerInfo !== originalFirstPlayer && playerInfo !== '';
                  }
                }
              }
            }
            return false;
          }, { timeout: 10000 }, currentFirstPlayer);

          console.log('Content successfully updated to next page');
          return true;
        } catch (timeoutError) {
          // If content didn't change, let's see what we have now
          const newFirstPlayer = await this.page.evaluate(() => {
            const tables = Array.from(document.querySelectorAll('.Table'));

            for (const table of tables) {
              const rows = table.querySelectorAll('tr');
              if (rows.length === 2 && rows[1]) {
                const playerRow = rows[1];
                const cells = playerRow.querySelectorAll('td');
                if (cells.length >= 2 && cells[1]) {
                  const playerInfo = cells[1].textContent?.trim() || '';
                  if (playerInfo && !playerInfo.includes('STATISTICS') && !playerInfo.includes('PROJECTIONS')) {
                    return playerInfo;
                  }
                }
              }
            }
            return '';
          });

          console.log(`Timeout waiting for content change. Original: "${currentFirstPlayer}", Current: "${newFirstPlayer}"`);

          // If the names are different, consider it successful
          if (newFirstPlayer && newFirstPlayer !== currentFirstPlayer) {
            console.log('Content did change despite timeout');
            return true;
          } else {
            console.log('Content did not change after button click');
            return false;
          }
        }
      } else {
        console.log('Could not find next page button');
      }
    } catch (error) {
      console.error('Error navigating to next page:', error);
    }

    return false;
  }

  async scrapeAllPlayers(maxPlayers: number = 400): Promise<ScrapingResult> {
    const allPlayers: Player[] = [];
    let currentPage = 1;

    console.log(`Starting to scrape up to ${maxPlayers} players...`);

    // Navigate to the first page
    console.log(`\\nScraping page ${currentPage}...`);
    await this.navigateToFirstPage();

    while (allPlayers.length < maxPlayers) {
      const players = await this.extractPlayersFromCurrentPage();

      if (players.length === 0) {
        console.log('No more players found, stopping...');
        break;
      }

      allPlayers.push(...players);
      console.log(`Page ${currentPage}: Found ${players.length} players (Total: ${allPlayers.length})`);

      if (allPlayers.length >= maxPlayers) {
        console.log(`Reached target of ${maxPlayers} players`);
        break;
      }

      // Try to go to next page
      const hasNext = await this.hasNextPage();
      if (hasNext) {
        const nextPageSuccess = await this.goToNextPage();
        if (nextPageSuccess) {
          currentPage++;
          console.log(`\\nScraping page ${currentPage}...`);
          // Add small delay to be respectful
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          console.log('Could not navigate to next page, stopping...');
          break;
        }
      } else {
        console.log('No more pages available, stopping...');
        break;
      }
    }

    return {
      players: allPlayers.slice(0, maxPlayers),
      totalScraped: allPlayers.length,
      lastPage: currentPage
    };
  }

  async scrapePlayersByPosition(position: string, maxPlayers: number = 100): Promise<ScrapingResult> {
    const allPlayers: Player[] = [];
    let currentPage = 1;

    console.log(`Starting to scrape up to ${maxPlayers} ${position} players...`);

    // Navigate to the first page with position filter
    console.log(`\\nScraping ${position} page ${currentPage}...`);
    await this.navigateToFirstPage(position);

    while (allPlayers.length < maxPlayers) {
      const players = await this.extractPlayersFromCurrentPage();

      if (players.length === 0) {
        console.log('No more players found, stopping...');
        break;
      }

      allPlayers.push(...players);
      console.log(`${position} Page ${currentPage}: Found ${players.length} players (Total: ${allPlayers.length})`);

      if (allPlayers.length >= maxPlayers) {
        console.log(`Reached target of ${maxPlayers} ${position} players`);
        break;
      }

      // Try to go to next page
      const hasNext = await this.hasNextPage();
      if (hasNext) {
        const nextPageSuccess = await this.goToNextPage();
        if (nextPageSuccess) {
          currentPage++;
          console.log(`\\nScraping ${position} page ${currentPage}...`);
          // Add small delay to be respectful
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          console.log('Could not navigate to next page, stopping...');
          break;
        }
      } else {
        console.log('No more pages available, stopping...');
        break;
      }
    }

    return {
      players: allPlayers.slice(0, maxPlayers),
      totalScraped: allPlayers.length,
      lastPage: currentPage
    };
  }

  async scrapeAllPositions(maxPlayersPerPosition: number = 100): Promise<{ forwards: ScrapingResult; defensemen: ScrapingResult; goalies: ScrapingResult }> {
    console.log('\\n=== Starting comprehensive position-based scraping ===\\n');

    // Scrape Forwards
    console.log('\\n🏒 SCRAPING FORWARDS (F)');
    const forwards = await this.scrapePlayersByPosition('F', maxPlayersPerPosition);

    // Scrape Defensemen
    console.log('\\n🛡️ SCRAPING DEFENSEMEN (D)');
    const defensemen = await this.scrapePlayersByPosition('D', maxPlayersPerPosition);

    // Scrape Goalies
    console.log('\\n🥅 SCRAPING GOALIES (G)');
    const goalies = await this.scrapePlayersByPosition('G', maxPlayersPerPosition);

    console.log('\\n=== Position-based scraping completed ===');
    console.log(`Total players scraped: ${forwards.totalScraped + defensemen.totalScraped + goalies.totalScraped}`);
    console.log(`Forwards: ${forwards.totalScraped}, Defensemen: ${defensemen.totalScraped}, Goalies: ${goalies.totalScraped}`);

    return {
      forwards,
      defensemen,
      goalies
    };
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async saveToFile(result: ScrapingResult, filename: string = 'hockey_players.json'): Promise<void> {
    const data = {
      scrapedAt: new Date().toISOString(),
      ...result
    };

    fs.writeFileSync(filename, JSON.stringify(data, null, 2));
    console.log(`\\nData saved to ${filename}`);
    console.log(`Total players: ${result.players.length}`);
  }

  async savePositionData(results: { forwards: ScrapingResult; defensemen: ScrapingResult; goalies: ScrapingResult }): Promise<void> {
    const combinedData = {
      scrapedAt: new Date().toISOString(),
      summary: {
        totalPlayers: results.forwards.totalScraped + results.defensemen.totalScraped + results.goalies.totalScraped,
        forwards: results.forwards.totalScraped,
        defensemen: results.defensemen.totalScraped,
        goalies: results.goalies.totalScraped
      },
      forwards: results.forwards,
      defensemen: results.defensemen,
      goalies: results.goalies
    };

    // Save combined data
    fs.writeFileSync('hockey_players_by_position.json', JSON.stringify(combinedData, null, 2));
    console.log(`\\nCombined position data saved to hockey_players_by_position.json`);

    // Save individual position files
    await this.saveToFile(results.forwards, 'hockey_forwards.json');
    await this.saveToFile(results.defensemen, 'hockey_defensemen.json');
    await this.saveToFile(results.goalies, 'hockey_goalies.json');

    console.log(`\\nPosition breakdown:`);
    console.log(`- Forwards: ${results.forwards.totalScraped} players`);
    console.log(`- Defensemen: ${results.defensemen.totalScraped} players`);
    console.log(`- Goalies: ${results.goalies.totalScraped} players`);
    console.log(`- Total: ${combinedData.summary.totalPlayers} players`);
  }
}