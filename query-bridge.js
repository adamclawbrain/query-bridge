// Query Bridge - Injectable GraphQL client for authenticated browser sessions
// Use this with Playwright/Puppeteer to make GraphQL queries through the browser's session

/**
 * Inject Query Bridge into a page and provide executeQuery function
 * @param {Page} page - Playwright Page or Puppeteer Page
 * @param {string} [customEndpoint] - Optional custom GraphQL endpoint
 */
async function injectQueryBridge(page, customEndpoint = null) {
  await page.evaluate((endpoint) => {
    if (window.__queryBridgeInjected) return;
    window.__queryBridgeInjected = true;

    let graphqlEndpoint = endpoint;

    // Find GraphQL endpoint from network requests if not provided
    function findGraphQLEndpoint() {
      const patterns = ['/graphql', '/api/graphql', '/api/v1/graphql', '/proxy/graphql'];
      
      // Check forms
      const forms = document.querySelectorAll('form[action]');
      for (const form of forms) {
        const action = form.getAttribute('action').toLowerCase();
        if (patterns.some(p => action.includes(p.replace('/', '')))) {
          return form.action;
        }
      }

      // Check meta tags
      const metaGraphql = document.querySelector('meta[name="graphql-endpoint"]');
      if (metaGraphql) return metaGraphql.content;

      // Check window variables
      for (const key in window) {
        if (key.toLowerCase().includes('graphql') && typeof window[key] === 'string') {
          return window[key];
        }
      }

      return null;
    }

    function isGraphQLUrl(url) {
      const urlStr = String(url).toLowerCase();
      return urlStr.includes('graphql') || urlStr.endsWith('/graphql') || urlStr.endsWith('/graphql/');
    }

    // Intercept to find endpoint
    const originalFetch = window.fetch;
    window.fetch = async function(...args) {
      const url = typeof args[0] === 'string' ? args[0] : args[0].url;
      if (isGraphQLUrl(url) && !graphqlEndpoint) {
        graphqlEndpoint = url;
      }
      return originalFetch.apply(this, args);
    };

    const originalXHROpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
      if (isGraphQLUrl(url) && !graphqlEndpoint) {
        graphqlEndpoint = url;
      }
      return originalXHROpen.apply(this, [method, url, ...rest]);
    };

    // Main executeQuery function
    window.executeQuery = async function(query, variables = {}, operationName = null) {
      if (!graphqlEndpoint) {
        graphqlEndpoint = findGraphQLEndpoint();
      }

      if (!graphqlEndpoint) {
        throw new Error('No GraphQL endpoint found. Provide one or visit a page that makes GraphQL requests.');
      }

      const body = { query };
      if (Object.keys(variables).length > 0) body.variables = variables;
      if (operationName) body.operationName = operationName;

      try {
        const response = await fetch(graphqlEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(body)
        });

        const data = await response.json();
        return { data: data.data, errors: data.errors, status: response.status };
      } catch (error) {
        return { data: null, errors: [{ message: error.message }], status: 0 };
      }
    };

    window.getGraphQLEndpoint = function() {
      return graphqlEndpoint || findGraphQLEndpoint();
    };

    window.queryBridgeReady = function() {
      return !!graphqlEndpoint || !!findGraphQLEndpoint();
    };

    console.log('[Query Bridge] Injected. executeQuery() ready.');
  }, customEndpoint);
}

/**
 * Execute a GraphQL query through the injected page
 * @param {Page} page - Playwright Page or Puppeteer Page
 * @param {string} query - GraphQL query string
 * @param {object} [variables={}] - Query variables
 * @param {string} [operationName=null] - Operation name
 */
async function executeQuery(page, query, variables = {}, operationName = null) {
  return await page.evaluate(async ({ q, v, op }) => {
    if (!window.executeQuery) {
      throw new Error('Query Bridge not injected. Call injectQueryBridge first.');
    }
    return await window.executeQuery(q, v, op);
  }, { q: query, v: variables, op: operationName });
}

/**
 * Get the current GraphQL endpoint
 * @param {Page} page - Playwright Page or Puppeteer Page
 */
async function getEndpoint(page) {
  return await page.evaluate(() => {
    return window.getGraphQLEndpoint ? window.getGraphQLEndpoint() : null;
  });
}

module.exports = { injectQueryBridge, executeQuery, getEndpoint };
