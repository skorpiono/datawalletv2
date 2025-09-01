import { handleEnrich } from './enrich';
import { handlePostMemory, handlePostBulk, handleSearch } from './memories';
import { getConfig } from './config';

/**
 * Entry point for the Cloudflare Worker.  Routes requests based on path
 * and method.  CORS headers are added to allow the browser extension
 * to call the Worker directly.
 */
export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    // Handle CORS preflight.
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type,Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }
    if (path === '/healthz') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }
    if (path === '/config' && request.method === 'GET') {
      const config = getConfig(env);
      return new Response(JSON.stringify(config), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }
    if (path === '/memories' && request.method === 'POST') {
      return handlePostMemory(request, env);
    }
    if (path === '/memories/bulk' && request.method === 'POST') {
      return handlePostBulk(request, env);
    }
    if (path === '/memories/search' && request.method === 'GET') {
      return handleSearch(request, env);
    }
    if (path === '/enrich' && request.method === 'POST') {
      return handleEnrich(request, env);
    }
    return new Response('Not found', {
      status: 404,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  },
};