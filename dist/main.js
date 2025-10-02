import { ESPNHockeyScraper } from './scraper.js';
async function main() {
    const scraper = new ESPNHockeyScraper();
    try {
        console.log('Initializing scraper...');
        await scraper.initialize();
        console.log('Starting to scrape ESPN fantasy hockey projections...');
        const result = await scraper.scrapeAllPlayers(100); // Test with 100 first
        console.log(`\nScraping completed!`);
        console.log(`Total players scraped: ${result.totalScraped}`);
        console.log(`Pages processed: ${result.lastPage}`);
        // Save to file
        await scraper.saveToFile(result);
    }
    catch (error) {
        console.error('Error during scraping:', error);
    }
    finally {
        await scraper.close();
    }
}
// Run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(console.error);
}
//# sourceMappingURL=main.js.map