(() => {
  const $ = selector => document.querySelector(selector);
  const TOPICS = ['filters', 'service', 'sos', 'visionlink', 'equipment', 'catcentral'];
  const ALLOWED = new Set(['www.williamadams.com.au', 'williamadams.com.au', 'parts.cat.com', 'vl.cat.com']);
  function allowedUrl(value) {
    try { const url = new URL(value); return url.protocol === 'https:' && ALLOWED.has(url.hostname) ? url.href : null; } catch { return null; }
  }
  function append(node) { $('#conversation').append(node); $('#conversation').scrollTop = $('#conversation').scrollHeight; }
  function link(text, href, className = '') {
    const safe = allowedUrl(href); if (!safe) return null;
    const a = document.createElement('a'); a.textContent = text + ' ↗'; a.href = safe;
    a.target = '_blank'; a.rel = 'noopener'; a.className = className; return a;
  }
  function card(data) {
    if (!allowedUrl(data.sourceUrl) || !allowedUrl(data.actionUrl)) throw new Error('Resource link was not approved');
    const box = document.createElement('article'); box.className = 'resource-card';
    const label = document.createElement('small'); label.textContent = data.status === 'live_public_page' ? 'WILLIAM ADAMS · PUBLIC SOURCE' : 'WILLIAM ADAMS · REVIEWED REFERENCE';
    const title = document.createElement('h3'); title.textContent = data.title;
    const facts = document.createElement('ul');
    for (const fact of (data.facts || []).slice(0, 4)) { const li = document.createElement('li'); li.textContent = fact; facts.append(li); }
    const note = document.createElement('p'); note.className = 'resource-note'; note.textContent = data.notice || data.limitations;
    const action = link(data.actionLabel, data.actionUrl, 'resource-action');
    const citation = link('Source page', data.sourceUrl, 'resource-citation');
    const stamp = document.createElement('p'); stamp.className = 'resource-stamp';
    stamp.textContent = data.checkedAt ? 'Public page checked ' + new Date(data.checkedAt).toLocaleString('en-AU', {timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short'}) : 'Reference reviewed ' + data.referenceReviewedAt;
    box.append(label, title, facts, note, action, citation, stamp); append(box);
    $('#resourceStatus').textContent = data.status === 'live_public_page' ? 'William Adams public resource retrieved' : 'Saved reference shown · Public page unavailable';
    return box;
  }
  async function lookup(topic, {signal} = {}) {
    if (!TOPICS.includes(topic)) throw new Error('Unknown William Adams resource');
    $('#resourceStatus').textContent = 'Looking up William Adams information…';
    try {
      const response = await fetch('/api/mock-resources?topic=' + encodeURIComponent(topic), {signal: signal || AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error('Resource lookup is unavailable');
      const data = await response.json(); if (signal?.aborted) throw new Error('Lookup cancelled');
      card(data); return data;
    } catch (error) {
      if (!signal?.aborted) $('#resourceStatus').textContent = 'Resource lookup could not finish · Please retry';
      throw error;
    }
  }
  function providedIdentifier(value) {
    const candidate = typeof value === 'string' ? value.trim().slice(0, 50) : '';
    if (!candidate || /WA-DEMO/i.test(candidate)) return 'Not supplied';
    const words = [...document.querySelectorAll('#conversation .bubble.user')].map(box => box.textContent).join(' ').toLowerCase();
    return words.includes(candidate.toLowerCase()) ? candidate : 'Not supplied';
  }
  function prepareEnquiry(args) {
    const model = $('#model').textContent.trim() === '323' ? '323' : '320';
    const summary = typeof args.summary === 'string' ? args.summary.trim().slice(0, 1200) : '';
    if (!summary) throw new Error('Describe the issue before preparing an enquiry');
    const serial = providedIdentifier(args.serialNumber), warning = providedIdentifier(args.warningCode);
    const text = `William Adams service enquiry — DRAFT\n\nMachine: Cat ${model}\nDemo asset: WA-DEMO-0${model} (example asset, not a serial number)\nSerial number: ${serial}\nWarning code: ${warning}\n\nIssue reported by operator:\n${summary}\n\nPlease advise the appropriate service or parts next step.\n\nThis draft has not been submitted. Machine identity, diagnosis and any part fitment need dealer verification.`;
    const box = document.createElement('article'); box.className = 'resource-card enquiry-card';
    const label = document.createElement('small'); label.textContent = 'SERVICE ENQUIRY · DRAFT ONLY';
    const title = document.createElement('h3'); title.textContent = 'Review your enquiry';
    const area = document.createElement('textarea'); area.value = text; area.rows = 10; area.setAttribute('aria-label', 'Editable service enquiry draft');
    const note = document.createElement('p'); note.className = 'resource-note'; note.textContent = 'Nothing has been sent. Edit the draft, copy it and submit it yourself on William Adams’ website.';
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'resource-action'; copy.textContent = 'Copy enquiry';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(area.value); copy.textContent = 'Copied'; } catch { area.focus(); area.select(); copy.textContent = 'Select text and copy'; } });
    const open = link('Open William Adams enquiry form', 'https://www.williamadams.com.au/pages/product-support/', 'resource-action');
    box.append(label, title, area, note, copy, open); append(box);
    return {prepared: true, submitted: false, model, assetId: `WA-DEMO-0${model}`, serialNumber: serial, warningCode: warning, summary,
      nextStep: 'Review and copy the draft, then submit it through the William Adams form. Nothing has been sent.'};
  }
  document.querySelectorAll('[data-resource-topic]').forEach(button => button.addEventListener('click', () => {
    const topic = button.dataset.resourceTopic;
    if (window.CatLive?.sendText(`Look up William Adams information about ${topic} and show me the relevant resource.`)) return;
    lookup(topic).catch(() => {});
  }));
  window.WAResources = {lookup, prepareEnquiry, allowedUrl};
})();
