import type { Player, ScrapingResult } from './types.js';
export declare class ESPNHockeyScraper {
    private baseUrl;
    private browser;
    private page;
    initialize(): Promise<void>;
    navigateToFirstPage(): Promise<void>;
    extractPlayersFromCurrentPage(): Promise<Player[]>;
    private parsePlayerInfo;
    private extractProjectionStats;
    private parseNumber;
    hasNextPage(): Promise<boolean>;
    goToNextPage(): Promise<boolean>;
    scrapeAllPlayers(maxPlayers?: number): Promise<ScrapingResult>;
    close(): Promise<void>;
    saveToFile(result: ScrapingResult, filename?: string): Promise<void>;
}
//# sourceMappingURL=scraper.d.ts.map