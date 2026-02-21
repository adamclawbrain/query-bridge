// Test script for Query Bridge
const { chromium } = require('playwright');
const { injectQueryBridge, executeQuery, getEndpoint } = require('./query-bridge');

(async () => {
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  
  // Navigate to the site first
  await page.goto('https://rickandmortyapi.com/');
  
  // Inject Query Bridge
  await injectQueryBridge(page);
  
  // Get the endpoint
  const endpoint = await getEndpoint(page);
  console.log('Endpoint:', endpoint);
  
  // Execute a query
  const result = await executeQuery(page, `
    query {
      characters(page: 1, filter: { name: "rick" }) {
        results {
          name
          species
        }
      }
    }
  `);
  
  console.log('Result:', JSON.stringify(result, null, 2));
  
  // Try a mutation (even though Rick and Morty API is read-only)
  const mutationResult = await executeQuery(page, `
    mutation {
      someMutation {
        id
      }
    }
  `);
  
  console.log('Mutation result:', JSON.stringify(mutationResult, null, 2));
  
  await browser.close();
})();
