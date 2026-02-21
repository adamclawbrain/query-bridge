# Query Bridge 🌉

Execute GraphQL queries through an authenticated browser session using Playwright or Puppeteer.

## Why?

Sometimes you need to make GraphQL requests but don't want to deal with authentication tokens. If you have a browser logged into a site, this lets you use that session to make queries.

## Installation

```bash
npm install playwright
npm install puppeteer  # if using Puppeteer instead
```

## Usage with Playwright

```javascript
const { chromium } = require('playwright');
const { injectQueryBridge, executeQuery, getEndpoint } = require('./query-bridge');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  // Navigate to the site (you'll be logged in if you were already authenticated)
  await page.goto('https://example.com');
  
  // Inject Query Bridge
  await injectQueryBridge(page);
  
  // Optionally get the detected endpoint
  const endpoint = await getEndpoint(page);
  console.log('GraphQL endpoint:', endpoint);
  
  // Execute a query
  const result = await executeQuery(page, `
    query {
      me {
        name
        email
      }
    }
  `);
  
  console.log('Result:', result);
  
  await browser.close();
})();
```

## Usage with Puppeteer

```javascript
const puppeteer = require('puppeteer');
const { injectQueryBridge, executeQuery, getEndpoint } = require('./query-bridge');

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto('https://example.com');
  await injectQueryBridge(page);
  
  const result = await executeQuery(page, `
    query {
      me { name }
    }
  `);
  
  console.log('Result:', result);
  await browser.close();
})();
```

## API

### injectQueryBridge(page, customEndpoint?)

Injects the Query Bridge into the page. Call this after navigating to the site.

- `page` - Playwright Page or Puppeteer Page object
- `customEndpoint` - Optional. If the GraphQL endpoint can't be detected automatically, provide it here.

### executeQuery(page, query, variables?, operationName?)

Executes a GraphQL query through the browser's session.

- `page` - Playwright Page or Puppeteer Page object
- `query` - GraphQL query string
- `variables` - Optional object with query variables
- `operationName` - Optional operation name

Returns:
```javascript
{
  data: { ... },    // The GraphQL response data
  errors: null,     // Any errors, or null if successful
  status: 200      // HTTP status code
}
```

### getEndpoint(page)

Returns the detected GraphQL endpoint URL.

## How It Works

1. Navigate to a site (browser session is authenticated)
2. Inject Query Bridge - it detects the GraphQL endpoint by watching network requests
3. Call `executeQuery()` - it makes requests using the browser's cookies/session
4. Get results back

## For Agents

This library lets an AI agent make authenticated GraphQL requests to any site. Just navigate to the site, inject, and query.

## License

MIT
