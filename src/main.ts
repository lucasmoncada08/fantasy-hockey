import { ESPNHockeyScraper } from './scraper.js';

async function main() {
  const scraper = new ESPNHockeyScraper();

  try {
    console.log('Initializing scraper...');
    await scraper.initialize();

    console.log('Starting to scrape ESPN fantasy hockey projections by position...');

    // Scrape top 100 players for each position
    const results = await scraper.scrapeAllPositions(100);

    console.log(`\nPosition-based scraping completed!`);

    // Save all the position data
    await scraper.savePositionData(results);

  } catch (error) {
    console.error('Error during scraping:', error);
  } finally {
    await scraper.close();
  }
}

// Run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}