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
          const cells = Array.from((row as any).querySelectorAll('td, th'));
          return cells.map(cell => (cell as any).textContent?.trim() || '');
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
      if (!playerTable) continue;
      const playerRows = Array.from(playerTable.querySelectorAll('tr'));
      if (playerRows.length >= 2) {
        const cells = Array.from((playerRows[1] as any).querySelectorAll('td'));
        if (cells.length >= 2) {
          const rank = (cells[0] as any).textContent?.trim();
          const playerInfo = (cells[1] as any).textContent?.trim();
          playerData.push({ rank, playerInfo });
        }
      }
    }
    return playerData;
  });

  // Find the problematic ones
  const problemPlayers = allPlayerInfo.filter(p =>
    p.playerInfo?.includes('Keller') ||
    p.playerInfo?.includes('Guenther') ||
    p.playerInfo?.includes('Hedman')
  );

  console.log('Problem players:', problemPlayers);

  // Look for filters, dropdowns, and pagination controls
  const pageControls = await page.evaluate(() => {
    const controls = {
      dropdowns: [] as any[],
      buttons: [] as any[],
      selects: [] as any[],
      pagination: [] as any[],
      filters: [] as any[]
    };

    // Find all select/dropdown elements
    const selects = Array.from(document.querySelectorAll('select'));
    controls.selects = selects.map(select => ({
      id: select.id,
      className: select.className,
      options: Array.from(select.options).map(opt => opt.text),
      value: select.value
    }));

    // Find buttons that might be filters or pagination
    const buttons = Array.from(document.querySelectorAll('button'));
    controls.buttons = buttons.map(btn => ({
      text: btn.textContent?.trim(),
      className: btn.className,
      disabled: btn.disabled
    })).filter(btn => btn.text);

    // Look for pagination specifically
    const paginationElements = Array.from(document.querySelectorAll('[class*="paginat"], [class*="Paginat"], [id*="paginat"], [id*="Paginat"]'));
    controls.pagination = paginationElements.map(el => ({
      tag: el.tagName,
      className: el.className,
      text: el.textContent?.trim()
    }));

    // Look for filter-related elements
    const filterElements = Array.from(document.querySelectorAll('[class*="filter"], [class*="Filter"], [class*="dropdown"], [class*="Dropdown"]'));
    controls.filters = filterElements.map(el => ({
      tag: el.tagName,
      className: el.className,
      text: el.textContent?.trim()?.substring(0, 100) // Limit text length
    }));

    return controls;
  });

  console.log('Page controls found:', JSON.stringify(pageControls, null, 2));

  // Check for any elements that might contain "show more" or similar text
  const showMoreElements = await page.evaluate(() => {
    const allElements = Array.from(document.querySelectorAll('*'));
    const relevantElements = allElements.filter(el => {
      const text = el.textContent?.toLowerCase() || '';
      return text.includes('show') || text.includes('more') || text.includes('all') ||
             text.includes('load') || text.includes('view') || text.includes('expand');
    });

    return relevantElements.slice(0, 10).map(el => ({
      tag: el.tagName,
      className: el.className,
      text: el.textContent?.trim()?.substring(0, 100)
    }));
  });

  console.log('Potential "show more" elements:', JSON.stringify(showMoreElements, null, 2));

  await browser.close();
}

debugPage().catch(console.error);