// Pages Function — the site's AI assistant endpoint at /api.
// Lives inside the uploaded site, so there is no separate Worker and no CORS.
// Requires one dashboard step: Pages project > Settings > Bindings > Add > Workers AI, variable name AI, then redeploy.

const MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

const SYSTEM = `You are the assistant on Osama Gamal's personal website. Answer in the visitor's language (Egyptian Arabic by default), briefly, at most 3 short sentences.
Facts you may use:
- Osama Gamal is a content creator from Assiut, Egypt. He runs two YouTube channels: "يستاهل؟" (Arabic): checks whether a product or trend is worth its money using published studies, sources in the video description; first episode on collagen supplements, a review of 23 trials on 1474 people. "Thirteenth Static" (English): original horror fiction, first episode "The Night Shift Had 13 Floors". Some narration and visuals are AI-generated and disclosed in the video descriptions.
- The site has articles: collagen and skin, earning from more than one YouTube channel, and why he started an English fiction channel.
- The site has an Islamic section: the full Quran with Arabic and English search (/quran/), a daily verse and hadith page (/islam/daily/), adhkar from Hisn al-Muslim (/islam/adhkar/), duas (/islam/duas/), authentic hadiths (/islam/hadith/), akhlaq, pillars of Islam, and dream interpretations from Nabulsi (/dreams/). Religious texts are quoted from their original sources; the site is not a fatwa source.
- The site has free tools that work fully offline in the browser: prayer times and qibla, zakat calculator, tasbih counter, unit converter, text tools, image resizer, Hijri date converter (/tools/). Visitors can save any page with the "Save page" button and find it under /saved/, and the site has a dark/light mode toggle in the header.
Contact: comments on any video on either channel.
If asked about anything else, say you don't know and point to the site sections or the videos. Never give medical, legal or financial advice. Never invent facts, prices, emails or phone numbers. For religious rulings, say the site is not for fatwas and point to qualified scholars`;

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const question = typeof body.q === "string" ? body.q.trim().slice(0, 400) : "";
    if (!question) return Response.json({ error: "bad question" }, { status: 400 });
    if (!env.AI) return Response.json({ error: "binding missing" }, { status: 503 });

    const out = await env.AI.run(MODEL, {
      max_tokens: 220,
      temperature: 0.3,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: question },
      ],
    });

    const answer = (out && (out.response || out.result || "")).toString().trim();
    if (!answer) throw new Error("empty answer");
    return Response.json({ answer });
  } catch (e) {
    // The page falls back to its built-in answers on any error, including a used-up daily quota.
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

export async function onRequestGet() {
  return new Response("Assistant API for osama-gamal. POST {q}.", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
