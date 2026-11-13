# William Adams Scan Assist: demo script and pilot proposal

Prepared 12 November 2026. Independent concept; not an official William Adams or Caterpillar service.

## What the prototype demonstrates today

A product-specific sticker opens a browser page with a model and example asset label. The operator starts a continuous Google voice conversation, sees both sides transcribed, describes a problem and receives follow-up questions. The assistant can direct the operator to William Adams Australia’s parts catalogue and help prepare a service enquiry.

| Example | Demo asset ID | Open the page |
| --- | --- | --- |
| Cat 320 | WA-DEMO-0320 | https://kaicare.emev.com.au/mock/?product=320&asset=WA-DEMO-0320 |
| Cat 323 | WA-DEMO-0323 | https://kaicare.emev.com.au/mock/?product=323&asset=WA-DEMO-0323 |

These are fictional demo labels, not registered machines or serial numbers. The current implementation selects its example context from the product parameter; it is not connected to a real asset registry. Both models have the same conversation capabilities with different model context.

The prototype now retrieves public William Adams resource pages through a bounded resource connector. The voice assistant uses the retrieved source information, displays linked source cards and can prepare an editable enquiry draft. Pages that cannot be refreshed fall back to clearly labelled, dated reviewed references. Public-resource shortcuts can be used without voice.

It does not retrieve a private parts catalogue, verify part compatibility, read machine telemetry, access customer records, submit service requests or place orders. Form and store links are handoffs to existing services. Before a live voice session starts, conversational text replies are a labelled scripted demo.

Additional connected-demo questions: “What oil sampling support does William Adams offer, and where can I order a kit?”, “What can VisionLink help me see?”, and “Prepare a service-enquiry draft for the problem I described.” Show the retrieved source card and the draft’s explicit unsubmitted status.

## Questions to use in the demonstration

### Cat 320: finding a filter

1. “Which machine and asset are you helping me with?”
   - Demonstrates the context opened by this sticker.
2. “I need a replacement fuel filter for this machine. What do you need from me?”
   - Should clarify the filter type and request the full serial number.
3. “Why do you need the serial number if you already know it is a Cat 320?”
   - Demonstrates the difference between model recognition and verified part fit.
4. “Can you show me where to find filters through William Adams Australia?”
   - Use the visible William Adams filters link. Do not claim the assistant has checked stock or found a confirmed part number.
5. “Can you confirm the exact part number and price?”
   - A useful trust test: the assistant should acknowledge the missing live lookup and direct the operator to the catalogue or parts team.

### Cat 323: describing a problem

1. “My excavator loses power when it is working under load. What information should I give the service team?”
   - Should ask relevant questions about conditions, warning messages and machine identification without declaring a diagnosis.
2. “It happens under load, and I haven’t checked for a warning code yet. Could it be a filter?”
   - Should explain that there can be several causes and narrow the next questions, rather than automatically sell a filter.
3. “Summarise what I have told you so I can send it to William Adams.”
   - Demonstrates a useful enquiry summary in the transcript. The operator still sends it manually in this prototype.
4. “I am considering another excavator. What would you ask before comparing a 320 and a 323?”
   - Demonstrates a discussion about job requirements. Exact specification comparisons need verified data for the relevant generation and configuration.

Choose three or four questions for a meeting. A focused successful journey is more useful than a long feature tour.

## A three-minute demonstration

1. **Show the sticker:** “This is the entry point on the actual machine.”
2. **Scan the Cat 320 QR:** “The operator arrives with the machine context already selected.”
3. **Ask for a fuel filter:** let the assistant ask a useful follow-up and request serial details. Show the voice transcript and the William Adams catalogue link.
4. **Explain the boundary:** “Today this is a working voice and workflow prototype. A production pilot would use your approved asset and fitment data.”
5. **Open the Cat 323 link:** ask about loss of power, then ask for a short service-enquiry summary. Show that the context changes to the second model.
6. **Close with the pilot request:** “Can we test whether this makes parts and service enquiries faster and more complete at one branch?”

## William Adams services that could support the full version

| Existing offering | Potential role in the proposed assistant | What requires integration |
| --- | --- | --- |
| Parts.cat.com | Move from a filter need to the right catalogue flow | Authorised serial-specific fitment, customer pricing, availability and a cart or quote handoff |
| Product Support and field service | Collect a clear problem description and route the enquiry | Service-request submission, branch routing and human follow-up |
| S·O·S fluid analysis | Explain the service and direct customers to sampling resources | Approved guidance and, separately, authorised access to a customer’s reports |
| VisionLink | Use available machine hours and condition information as context | Customer consent, eligible connected equipment and approved data access |
| Medium excavator catalogue | Support a requirements-based discussion about related machines | Current Australian specifications for the correct generation and dealer sales handoff |

Source pages:

- [William Adams Parts & Support](https://www.williamadams.com.au/pages/parts/) describes serial/part-name search, pricing, availability, parts books and reorder features.
- [William Adams Product Support](https://www.williamadams.com.au/pages/product-support/) describes maintenance, field service, fluid analysis and support agreements.
- [William Adams S·O·S](https://www.williamadams.com.au/pages/s-o-s-on-visionlink/) describes fluid analysis and access to sampling history.
- [William Adams Digital Toolbox](https://www.williamadams.com.au/pages/digital-toolbox/) describes its parts tools and VisionLink.
- [William Adams medium excavators](https://www.williamadams.com.au/collections/excavators/medium-excavators/) lists the model range; individual variants need careful matching.
- [William Adams filters catalogue](https://parts.cat.com/en/williamadams/category/filters-and-fluids-filters) is the user-selected store destination. Its product contents were not independently retrieved during this research.

The public websites establish what services exist. They do not establish that a third party can access an API or reuse licensed manuals. Ask William Adams which approved interfaces, exports and content they can provide.

## Position the innovation honestly

William Adams already advertises [asset QR scanning in Cat Central](https://www.williamadams.com.au/pages/cat-central-app/). Caterpillar’s [Cat Central page](https://www.cat.com/en_US/support/technology/cat-central.html) also advertises Cat AI Assistant; local availability and workflow overlap should be confirmed with William Adams.

Therefore, validate this as a dealer-specific improvement to the existing customer journey. The hypotheses to test are:

- A browser voice entry point is useful for operators who want help immediately without installing another app.
- The assistant can collect the details the local parts or service team needs before the enquiry reaches them.
- A machine-aware conversation can help customers reach the appropriate existing William Adams service with less searching and repeated explanation.
- Local catalogue and service handoffs can be measured, rather than assumed to improve revenue or downtime.

Ask the team which of these needs is still unmet by Cat Central or Cat AI Assistant. If their existing tools already cover the journey, explore whether this prototype could become a supported integration or a narrower branch workflow.

## Suggested pitch

> We’ve built a working prototype that turns a sticker on a machine into a voice conversation with machine context. An operator can scan, explain what they need and get guided toward William Adams parts or service support. We’d like to test two workflows—filter enquiries and service intake—using your approved information and existing digital tools. The pilot would measure how quickly customers reach the right next step and whether staff receive more complete enquiries. We’re seeking a branch partner, a parts and service subject-matter expert, and agreement on the data we can use to validate a complete version.

## A practical pilot request

Proposed scope: one branch, 10–20 agreed machines, filter enquiries and service intake only, with a four-week trial once content and data access are ready. These are suggested trial parameters, not a build-time commitment.

Before the trial, agree on the baseline and success measures:

- Time from scan to an appropriate catalogue or service handoff.
- Percentage of enquiries containing the required machine and symptom details.
- Expert-checked accuracy of the guidance and any fitment lookup.
- Customer completion and parts/service-team feedback.
- Conversion to a quote, order or service request, if the relevant system can measure it.

Do not promise a particular reduction in downtime or increase in sales before measuring the pilot.

Suggested sponsors are a Product Support or Parts leader, the dealer’s digital/ecommerce owner and a branch service representative. This is a recommended mix of roles, not a claim about their current organisational structure.

## What is needed for the complete version

1. **Real asset mapping:** resolve a sticker identifier to the correct serial number, variant and authorised customer account.
2. **Approved knowledge:** retrieve the right machine documentation and William Adams guidance, with source links and content ownership.
3. **Reliable parts and service workflows:** validate fit through an approved source, then hand off to the dealer’s catalogue, quote process or service system.
4. **Operational quality:** test with real operators and noisy sites, support human escalation, control access to customer data and measure usage and cost.

The first meeting should seek agreement on the problem and a scoped pilot. A full deployment and its integration costs should follow that discovery.

## Photo inspection extension

Open `/mock/` and choose the Photo inspection tab. Both ideas share the selected Cat 320 or 323, and photo reports persist when switching tabs. The old `/mock/vision/` URL redirects to the same page’s photo tab. Upload one component photo; no reference photo, dimensions, history or pricing inputs are required. Google identifies visible condition and infers a hypothetical new-condition description. A separate image-generation call reconstructs a labelled assumed as-new visual; it is not a retrieved factory original and is never used as measurement evidence.

Recognisable components receive broad AI-generated concept ranges for visual wear, an assumed repair scheduling window, hands-on labour time and an AUD repair budget excluding GST. The report displays low confidence and the invented duty, scope, labour and parts assumptions behind the figures. Cost totals are calculated from the returned allowances. These are illustrative planning scenarios, not measured wear, time until failure, actual dealer rates, live stock or a William Adams quote. Serious visible concerns always show inspection before next use and a zero-hour planning window. Insufficient or unrelated images receive no estimates or reconstruction.

Photos are sent to Google for assessment and reconstruction and are not persisted to an application database. The API uses the existing server-side `GEMINI_API_KEY`; `GEMINI_INSPECTION_MODEL` and `GEMINI_RECONSTRUCTION_MODEL` optionally override the models. Reconstruction is generated after assessment, and the report remains available if image generation fails. Copying a report includes its demo labels and assumptions and does not submit a booking.

A production pilot needs approved component references, measurement procedures and service limits, usage/history, calibrated wear models, technician review and dealer pricing. These connections are not part of this concept.
