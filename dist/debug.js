import puppeteer from 'puppeteer';
async function debugPage() {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto('https://fantasy.espn.com/hockey/players/projections?leagueFormatId=2', {
        waitUntil: 'networkidle2'
    });
    console.log('Page loaded, taking screenshot...');
    await page.screenshot({ path: 'debug-page.png', fullPage: true });
    // Get all table elements
    const tables = await page.$$eval('table', tables => {
        return tables.map((table, index) => ({
            index,
            classes: table.className,
            rows: table.querySelectorAll('tr').length
        }));
    });
    console.log('Found tables:', tables);
    // Test the new approach
    const playerTables = await page.$$eval('.Table', tables => {
        return tables.slice(0, 3).map((table, index) => {
            const rows = Array.from(table.querySelectorAll('tr'));
            return {
                index,
                rowCount: rows.length,
                rows: rows.map(row => {
                    const cells = Array.from(row.querySelectorAll('td, th'));
                    return cells.map(cell => cell.textContent?.trim() || '');
                })
            };
        });
    });
    console.log('First few player tables:', JSON.stringify(playerTables, null, 2));
    // Look for specific problematic players
    const allPlayerInfo = await page.$$eval('.Table', tables => {
        const playerData = [];
        for (let i = 0; i < tables.length; i += 2) {
            const playerTable = tables[i];
            if (!playerTable)
                continue;
            const playerRows = Array.from(playerTable.querySelectorAll('tr'));
            if (playerRows.length >= 2) {
                const cells = Array.from(playerRows[1].querySelectorAll('td'));
                if (cells.length >= 2) {
                    const rank = cells[0].textContent?.trim();
                    const playerInfo = cells[1].textContent?.trim();
                    playerData.push({ rank, playerInfo });
                }
            }
        }
        return playerData;
    });
    // Find the problematic ones
    const problemPlayers = allPlayerInfo.filter(p => p.playerInfo?.includes('Keller') ||
        p.playerInfo?.includes('Guenther') ||
        p.playerInfo?.includes('Hedman'));
    console.log('Problem players:', problemPlayers);
    await browser.close();
}
debugPage().catch(console.error);
//# sourceMappingURL=debug.js.map