# KaiCare

KaiCare is a collection of AI support prototypes for conversational assistance, equipment servicing, and photo-based inspection.

| Prototype | What it demonstrates |
| --- | --- |
| [KaiCare](https://emev-zeno.github.io/kai-care/) | A browser-based voice assistant that supports a spoken conversation and displays a transcript. |
| [Scan Assist](https://emev-zeno.github.io/kai-care/mock/) | A QR code opens a support session with context for an example machine. Operators can ask about parts and servicing, review public resources, and draft a service enquiry. |
| [Vision Inspection](https://emev-zeno.github.io/kai-care/mock/vision/) | A photo-based inspection prototype that documents visible condition and identifies what additional evidence would help assess a component. |

The public landing pages are static and make no AI API calls. To see a working prototype, [request a walkthrough with John Mathew on LinkedIn](https://www.linkedin.com/in/john-mathew-au).

The equipment demos use example assets and public reference material. Confirm parts fitment with the dealer and have equipment condition assessed by a qualified person.

## Repository

The application and its server endpoints are on `main`. The static landing pages are on `gh-pages`.

To run the frontend locally:

```sh
npm ci
npm run dev
```

The interactive AI features require the server endpoints and a server-side `GEMINI_API_KEY`. Keep the key in the backend environment and out of client code.
