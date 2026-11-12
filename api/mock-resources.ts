import type { VercelRequest, VercelResponse } from '@vercel/node';
import {isResourceTopic, lookupResource} from '../lib/wa-resources.js';

const cache = new Map<string, {expires: number; value: Awaited<ReturnType<typeof lookupResource>>}>();
export function createResourceHandler(fetcher: typeof fetch = fetch) {
  return async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'GET') {res.setHeader('Allow', 'GET'); return res.status(405).json({error: 'Use GET.'});}
    const topic = req.query?.topic;
    if (typeof topic !== 'string' || !isResourceTopic(topic)) return res.status(400).json({error: 'Choose filters, service, sos, visionlink, equipment or catcentral.'});
    const saved = cache.get(topic);
    if (saved && saved.expires > Date.now()) {
      res.setHeader('Cache-Control', saved.value.status === 'live_public_page' ? 'public, max-age=60, s-maxage=300' : 'no-store');
      return res.status(200).json({...saved.value, cached: true});
    }
    const value = await lookupResource(topic, fetcher);
    cache.set(topic, {expires: Date.now() + (value.status === 'live_public_page' ? 300_000 : 30_000), value});
    res.setHeader('Cache-Control', value.status === 'live_public_page' ? 'public, max-age=60, s-maxage=300' : 'no-store');
    return res.status(200).json({...value, cached: false});
  };
}
export default createResourceHandler();
