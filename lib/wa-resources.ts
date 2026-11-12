export const REVIEWED_AT = '2026-11-12';
export const FILTER_URL = 'https://parts.cat.com/en/williamadams/category/filters-and-fluids-filters';
const BASE = 'https://www.williamadams.com.au';

export const RESOURCES = {
  filters: {
    title: 'William Adams parts and filters',
    sourceUrl: `${BASE}/pages/parts/`, actionUrl: FILTER_URL, actionLabel: 'Browse William Adams filters',
    start: 'MAKE SEARCHING AND FINDING YOUR PARTS SIMPLE',
    facts: [
      { match: /serial/i, text: 'The parts store supports looking up parts using a serial number or part name.' },
      { match: /pricing.*availability/i, text: 'Pricing and availability are provided by the dealer’s parts store; this demo does not retrieve them.' },
      { match: /order history|re.order/i, text: 'The store supports order history and repeat ordering.' },
    ],
    limitations: 'A full machine serial number and a dealer catalogue check are needed to confirm a part. No part number, stock or price has been verified here.',
  },
  service: {
    title: 'William Adams product support and field service',
    sourceUrl: `${BASE}/pages/product-support/`, actionUrl: `${BASE}/pages/product-support/#contact-us`, actionLabel: 'Open William Adams service enquiry',
    start: 'HELPING YOU ACHIEVE THE LOWEST COST PER HOUR',
    facts: [
      { match: /field service/i, text: 'William Adams provides field service as well as workshop support.' },
      { match: /preventative maintenance/i, text: 'Its support services include preventative maintenance and customer support agreements.' },
      { match: /undercarriage.*hydraulics|hydraulics.*undercarriage/i, text: 'Product support covers systems including hydraulics, undercarriage, engines and power train.' },
    ],
    limitations: 'A draft is not a submitted enquiry or a booking. William Adams must assess the fault and confirm service arrangements.',
  },
  sos: {
    title: 'William Adams S·O·S fluid analysis',
    sourceUrl: `${BASE}/pages/s-o-s-on-visionlink/`, actionUrl: `${BASE}/pages/order-parts-kits/`, actionLabel: 'View sampling kits and ordering information',
    start: 'S-O-S Fluid Analysis',
    facts: [
      { match: /Clayton/i, text: 'William Adams operates an S·O·S laboratory at its Clayton Customer Solutions Centre.' },
      { match: /coolants.*diesel|diesel.*coolants/i, text: 'The laboratory analyses lubrication fluids, coolant, diesel fuel and other specialised samples.' },
      { match: /sampling history/i, text: 'Registered customers can access sampling history and analysis reports online.' },
    ],
    limitations: 'This connection provides public service information. It cannot access an operator’s sample reports or diagnose a machine from them.',
  },
  visionlink: {
    title: 'William Adams VisionLink and digital tools',
    sourceUrl: `${BASE}/pages/digital-toolbox/`, actionUrl: 'https://vl.cat.com/', actionLabel: 'Open VisionLink sign-in',
    start: 'Utilise Cat Central',
    facts: [
      { match: /hours.*location/i, text: 'William Adams describes access to equipment hours and location through VisionLink.' },
      { match: /health/i, text: 'Its digital toolbox includes tools for equipment inventory and health management.' },
      { match: /Cat Central.*Parts.cat.com/i, text: 'Cat Central and Parts.cat.com are existing parts-ordering tools in its digital toolbox.' },
    ],
    limitations: 'The customer must sign in to their own eligible account. No live machine hours, location, fuel readings or health records are connected to this demo.',
  },
  equipment: {
    title: 'William Adams medium excavators',
    sourceUrl: `${BASE}/collections/excavators/medium-excavators/`, actionUrl: `${BASE}/collections/excavators/medium-excavators/`, actionLabel: 'Explore William Adams excavators',
    start: 'Medium Excavators',
    facts: [
      { match: /320/i, text: 'The medium-excavator catalogue includes Cat 320 models.' },
      { match: /323/i, text: 'The catalogue also lists Cat 323 models.' },
      { match: /330/i, text: 'Cat 330 models are also listed in the range.' },
    ],
    limitations: 'Different generations and configurations can share a model name. Exact specifications, suitability, pricing and availability require dealer confirmation.',
  },
  catcentral: {
    title: 'William Adams Cat Central app',
    sourceUrl: `${BASE}/pages/cat-central-app/`, actionUrl: `${BASE}/pages/cat-central-app/`, actionLabel: 'Explore Cat Central',
    start: 'The Cat Central App',
    facts: [
      { match: /Asset QR Scanning/i, text: 'Cat Central already supports scanning an asset QR code for equipment-specific parts and resources.' },
      { match: /maintenance.*support/i, text: 'The app provides maintenance and support information alongside parts shopping.' },
    ],
    limitations: 'This prototype is independent and is not a Cat Central or dealer-account integration.',
  },
} as const;
export type ResourceTopic = keyof typeof RESOURCES;
export function isResourceTopic(topic: unknown): topic is ResourceTopic {
  return typeof topic === 'string' && Object.prototype.hasOwnProperty.call(RESOURCES, topic);
}

export function extractPublicText(html: string) {
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1];
  if (!main) throw new Error('Public content was not available');
  return main.replace(/<(script|style|nav|header|footer|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(?:nbsp|amp|quot|apos|lt|gt|#39);/g, entity => ({'&nbsp;':' ','&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'"}[entity] || ' '))
    .replace(/\s+/g, ' ').trim();
}

export async function lookupResource(topic: ResourceTopic, fetcher: typeof fetch = fetch) {
  const source = RESOURCES[topic];
  const checkedAt = new Date().toISOString();
  const common = {topic, title: source.title, sourceUrl: source.sourceUrl, actionUrl: source.actionUrl,
    actionLabel: source.actionLabel, limitations: source.limitations, referenceReviewedAt: REVIEWED_AT};
  try {
    let url: string = source.sourceUrl;
    let response: Response | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      response = await fetcher(url, {redirect: 'manual', signal: AbortSignal.timeout(7000), headers: {'Accept': 'text/html', 'User-Agent': 'ScanAssistDemo/1.0 (public resource lookup)'}});
      if (response.status >= 300 && response.status < 400) {
        const next = new URL(response.headers.get('location') || '', url);
        if (next.protocol !== 'https:' || !['williamadams.com.au', 'www.williamadams.com.au'].includes(next.hostname)) throw new Error('Unexpected redirect');
        url = next.href; continue;
      }
      break;
    }
    if (!response?.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Source unavailable');
    const text = extractPublicText((await response.text()).slice(0, 2_000_000));
    const facts = source.facts.filter(fact => fact.match.test(text)).map(fact => fact.text);
    if (!facts.length) throw new Error('Source content changed');
    const offset = text.toLowerCase().indexOf(source.start.toLowerCase());
    const excerpt = text.slice(Math.max(0, offset)).split(' ').slice(0, 25).join(' ');
    return {...common, status: 'live_public_page' as const, checkedAt, facts, excerpt};
  } catch {
    return {...common, status: 'reviewed_reference' as const, checkedAt: null,
      facts: source.facts.map(fact => fact.text), excerpt: '',
      notice: `The public page could not be refreshed. These are reference summaries reviewed on ${REVIEWED_AT}; do not call them a live lookup.`};
  }
}
