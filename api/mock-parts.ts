import type {VercelRequest, VercelResponse} from '@vercel/node';
import {lookupFilterParts, validFilterType} from '../lib/filter-parts.js';
const cache = new Map<string, {expires: number; value: Awaited<ReturnType<typeof lookupFilterParts>>}>();
export function createPartsHandler(fetcher: typeof fetch = fetch) {
  return async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'GET') {res.setHeader('Allow','GET');return res.status(405).json({error:'Use GET.'});}
    const product=req.query?.product, filterType=req.query?.filter, prefix=req.query?.prefix;
    if (typeof product!=='string'||!['320','323'].includes(product)||!validFilterType(filterType)||typeof filterType!=='string') return res.status(400).json({error:'Choose a supported demo model and engine_oil, fuel, air or hydraulic filter.'});
    if (prefix!==undefined&&(typeof prefix!=='string'||!/^\s*[a-z0-9]{3}\s*$/i.test(prefix))) return res.status(400).json({error:'Use only the three-character serial prefix, not the full serial number.'});
    const key=`${product}:${filterType}:${prefix||'demo'}`,saved=cache.get(key);
    if(saved&&saved.expires>Date.now()) {res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');return res.status(200).json({...saved.value,cached:true});}
    const value=await lookupFilterParts(product,filterType,prefix,fetcher);
    cache.set(key,{value,expires:Date.now()+300_000});
    res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');return res.status(200).json({...value,cached:false});
  };
}
export default createPartsHandler();
