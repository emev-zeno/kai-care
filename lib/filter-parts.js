export const PARTS_REVIEWED_AT = '2026-11-13';
export const GUIDE_URL = 'https://www.cat.com/en_AU/support/caterpillar-service-center/cat-320-320GC-323-maintenance-and-service.html';
export const DEMO_VARIANTS = { '320': {prefix: 'ZBN', allowed: ['ZBN']}, '323': {prefix: 'YBL', allowed: ['YBL', 'RAZ']} };
export const FILTER_PARTS = {
  engine_oil: [
    {number: '322-3155', name: 'Advanced Efficiency Lube Filter Assembly', purpose: 'Engine oil filtration'},
  ],
  fuel: [
    {number: '360-8960', name: 'Engine Fuel Filter Element', purpose: 'Fuel filtration'},
    {number: '421-9625', name: 'Fuel Screen', purpose: 'In-line fuel screen', excludePrefixes: ['RAZ']},
  ],
  air: [
    {number: '479-8989', name: 'Primary Ultra High Efficiency Engine Air Filter', purpose: 'Primary engine air filtration'},
    {number: '479-8991', name: 'Secondary Standard Efficiency Engine Air Filter', purpose: 'Secondary engine air filtration'},
  ],
  hydraulic: [
    {number: '491-5241', name: 'Return Hydraulic Filter', purpose: 'Hydraulic oil return filtration'},
  ],
};
export function validFilterType(value) {return typeof value === 'string' && Object.prototype.hasOwnProperty.call(FILTER_PARTS, value);}
function cleanText(html) {return html.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();}
export function extractPartName(html, number) {
  const headings = [...html.matchAll(/<(h1|title)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(match => cleanText(match[2]));
  for (const heading of headings) {
    const start = heading.indexOf(number + ':');
    if (start < 0) continue;
    const title = heading.slice(start + number.length + 1).split('|')[0].trim();
    if (title.length > 3 && title.length < 150) return title;
  }
  return null;
}
async function fetchPublic(url, fetcher) {
  const signal = AbortSignal.timeout(4500);
  for (let count = 0; count < 3; count++) {
    const response = await fetcher(url, {redirect: 'manual', signal, headers: {'Accept': 'text/html'}});
    if (response.status >= 300 && response.status < 400) {
      const next = new URL(response.headers.get('location') || '', url);
      if (next.protocol !== 'https:' || !['parts.cat.com', 'www.cat.com', 'cat.com'].includes(next.hostname)) throw new Error('Unapproved redirect');
      url = next.href; continue;
    }
    if (!response.ok) throw new Error('Public reference unavailable');
    return {html: (await response.text()).slice(0, 2_000_000), url};
  }
  throw new Error('Too many redirects');
}
export async function lookupFilterParts(product, filterType, prefix, fetcher = fetch) {
  if (!['320', '323'].includes(product) || !validFilterType(filterType)) throw new Error('Unsupported model or filter type');
  const variant = DEMO_VARIANTS[product];
  const serialPrefix = prefix ? String(prefix).trim().toUpperCase().slice(0, 3) : variant.prefix;
  const common = {product, filterType, referencePrefix: serialPrefix, isDemoVariant: !prefix, fitmentConfirmed: false,
    price: null, availability: null, guideUrl: GUIDE_URL, referenceReviewedAt: PARTS_REVIEWED_AT,
    limitations: 'These are manufacturer-reference parts for the stated serial-prefix variant. Confirm the full machine serial number and current configuration with William Adams before ordering. Price and stock are not connected.'};
  if (!variant.allowed.includes(serialPrefix)) return {...common, status: 'variant_not_covered', parts: [],
    notice: `No reviewed Cat ${product} filter reference is configured for prefix ${serialPrefix}. Do not substitute the demo prefix or invent a matching part.`};
  const candidates = FILTER_PARTS[filterType].filter(part => !part.excludePrefixes?.includes(serialPrefix));
  const guidePromise = fetchPublic(GUIDE_URL, fetcher).catch(() => null);
  const parts = await Promise.all(candidates.map(async part => {
    const sourceUrl = `https://parts.cat.com/en/catcorp/product/${part.number}`;
    const page = await fetchPublic(sourceUrl, fetcher).catch(() => null);
    const fetchedName = page ? extractPartName(page.html, part.number) : null;
    return {number: part.number, name: fetchedName || part.name, purpose: part.purpose,
      spokenNumber: part.number.split('').map(character => character === '-' ? 'dash' : character).join(' '),
      sourceUrl, storeUrl: `https://parts.cat.com/en/williamadams/product/${part.number}`,
      nameSource: fetchedName ? 'public_product_page' : 'reviewed_manufacturer_reference',
      nameCheckedAt: fetchedName ? new Date().toISOString() : null};
  }));
  const guide = await guidePromise;
  const guideHasReferences = !!guide && guide.html.includes(serialPrefix) && candidates.every(part => guide.html.includes(part.number));
  return {...common, status: guideHasReferences ? 'public_reference_checked' : 'reviewed_reference',
    guideCheckedAt: guideHasReferences ? new Date().toISOString() : null, parts,
    notice: guideHasReferences ? 'The public manufacturer guide was refreshed. This is still reference information, not serial-specific fitment confirmation.'
      : `Using manufacturer references reviewed on ${PARTS_REVIEWED_AT}; the guide could not be refreshed. Names and numbers can be read aloud as references, never as confirmed fitment.`};
}
