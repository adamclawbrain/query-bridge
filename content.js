// Query Bridge - Injects executeQuery function into the page

(function() {
  if (window.__queryBridgeInjected) return;
  window.__queryBridgeInjected = true;

  // Find GraphQL endpoint on this page
  function findGraphQLEndpoint() {
    // Check common GraphQL endpoints in the page
    const graphqlPatterns = [
      '/graphql',
      '/api/graphql',
      '/api/v1/graphql',
      '/proxy/graphql',
      'graphql.php',
      '/graphQL'
    ];

    // Look for forms that POST to GraphQL
    const forms = document.querySelectorAll('form[action]');
    for (const form of forms) {
      const action = form.getAttribute('action').toLowerCase();
      if (graphqlPatterns.some(p => action.includes(p.toLowerCase().replace('/', '')))) {
        return form.action;
      }
    }

    // Look for meta tags or scripts with GraphQL info
    const metaGraphql = document.querySelector('meta[name="graphql-endpoint"]');
    if (metaGraphql) return metaGraphql.content;

    // Check window.__GRAPHCMS_CONFIG or similar
    for (const key in window) {
      if (key.toLowerCase().includes('graphql') && typeof window[key] === 'string') {
        return window[key];
      }
    }

    return null;
  }

  // Extract endpoint from a fetch/XHR URL
  function isGraphQLUrl(url) {
    const urlStr = String(url).toLowerCase();
    return urlStr.includes('graphql') || 
           urlStr.endsWith('/graphql') ||
           urlStr.endsWith('/graphql/');
  }

  // Intercept network requests to find the GraphQL endpoint
  let graphqlEndpoint = null;

  // Try to find endpoint on page load
  graphqlEndpoint = findGraphQLEndpoint();

  // Override fetch to capture GraphQL calls
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const url = typeof args[0] === 'string' ? args[0] : args[0].url;
    
    if (isGraphQLUrl(url) && !graphqlEndpoint) {
      graphqlEndpoint = url;
      console.log('[Query Bridge] Found GraphQL endpoint:', url);
    }
    
    return originalFetch.apply(this, args);
  };

  // Override XHR to capture GraphQL calls
  const originalXHROpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (isGraphQLUrl(url) && !graphqlEndpoint) {
      graphqlEndpoint = url;
      console.log('[Query Bridge] Found GraphQL endpoint:', url);
    }
    return originalXHROpen.apply(this, [method, url, ...rest]);
  };

  // The main function: execute a GraphQL query
  window.executeQuery = async function(query, variables = {}, operationName = null) {
    // Find endpoint if we don't have one yet
    if (!graphqlEndpoint) {
      graphqlEndpoint = findGraphQLEndpoint();
    }

    if (!graphqlEndpoint) {
      // Try one more time - look at all network requests in the last 2 seconds
      console.warn('[Query Bridge] No GraphQL endpoint found. Make sure to visit a page that makes GraphQL requests first.');
      throw new Error('No GraphQL endpoint found. Visit a page that uses GraphQL first.');
    }

    const body = {
      query: query
    };

    if (Object.keys(variables).length > 0) {
      body.variables = variables;
    }

    if (operationName) {
      body.operationName = operationName;
    }

    try {
      const response = await fetch(graphqlEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Keep existing auth headers from the page
          ...Object.fromEntries(
            [...document.cookie.split(';').map(c => c.trim())].map(c => ['Cookie', c])
          )
        },
        credentials: 'include', // Use the page's session
        body: JSON.stringify(body)
      });

      const data = await response.json();
      
      return {
        data: data.data,
        errors: data.errors,
        status: response.status
      };
    } catch (error) {
      return {
        data: null,
        errors: [{ message: error.message }],
        status: 0
      };
    }
  };

  // Helper to get current endpoint
  window.getGraphQLEndpoint = function() {
    if (!graphqlEndpoint) {
      graphqlEndpoint = findGraphQLEndpoint();
    }
    return graphqlEndpoint;
  };

  // Helper to check if ready
  window.queryBridgeReady = function() {
    return !!graphqlEndpoint || !!findGraphQLEndpoint();
  };

  console.log('[Query Bridge] Loaded. executeQuery() is available.');
  console.log('[Query Bridge] Current endpoint:', graphqlEndpoint);
})();