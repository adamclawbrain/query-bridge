# Query Bridge 🌉

A Chrome extension that exposes a global `executeQuery()` function to execute GraphQL queries through the browser's authenticated session.

## Why?

Sometimes you need to make GraphQL requests but don't want to deal with authentication tokens. If you already have a browser logged into the site, this extension lets you use that session to make queries.

## How It Works

1. Install the extension in Chrome
2. Visit a site that uses GraphQL (the extension detects the endpoint automatically)
3. The extension injects `executeQuery()` into the page
4. Use CDP (via Puppeteer/Playwright) to call the function

## Usage via CDP

```javascript
// Using Playwright
const result = await page.evaluate(async (query, variables) => {
  return await window.executeQuery(query, variables);
}, `
  query {
    me {
      name
      email
    }
  }
`, {});

console.log(result);
```

## API

### `window.executeQuery(query, variables, operationName)`

- `query` (string): GraphQL query or mutation
- `variables` (object, optional): Query variables
- `operationName` (string, optional): Operation name

Returns:
```json
{
  "data": { ... },
  "errors": null,
  "status": 200
}
```

### `window.getGraphQLEndpoint()`

Returns the detected GraphQL endpoint URL.

### `window.queryBridgeReady()`

Returns `true` if the endpoint has been detected.

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `query-bridge` folder

## Requirements

- The page must have made at least one GraphQL request for the extension to detect the endpoint
- Use Chrome DevTools Protocol (CDP) to call the function from an external script

## License

MIT