// Pages Function — the site's AI assistant endpoint at /api.
// Lives inside the uploaded site, so there is no separate Worker and no CORS.
// Engine: Gemini when GEMINI_API_KEY is set on the Pages project, otherwise the
// free Workers AI binding (variable name AI). Either way the answer comes back
// as {answer}. Nothing private goes into the prompt: site facts only.

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];
const WORKERS_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

const SYSTEM = `You are the assistant on Osama Gamal's personal website. Answer in the visitor's language (Egyptian Arabic by default), briefly, at most 3 short sentences.
حقائق ثابتة بالعربي (التزم بها حرفيًا): أسامة جمال من أسيوط في مصر، مش من أسوان ومش من القاهرة. عنده قناتين على يوتيوب: «يستاهل؟» بالعربي، و«Thirteenth Static» بالإنجليزي. الموقع فيه قسم إسلامي وأدوات مجانية ومكتبة نصوص قانونية.
Facts you may use:
- Osama Gamal is a content creator from Assiut (أسيوط), Egypt, not Aswan and not Cairo. He runs two YouTube channels: "يستاهل؟" (Arabic): checks whether a product or trend is worth its money using published studies, sources in the video description; first episode on collagen supplements, a review of 23 trials on 1474 people. "Thirteenth Static" (English): original horror fiction, first episode "The Night Shift Had 13 Floors". Some narration and visuals are AI-generated and disclosed in the video descriptions.
- The site has articles: collagen and skin, earning from more than one YouTube channel, and why he started an English fiction channel.
- The site has an Islamic section: the full Quran with Arabic and English search (/quran/), a daily verse and hadith page (/islam/daily/), adhkar from Hisn al-Muslim (/islam/adhkar/), duas (/islam/duas/), authentic hadiths (/islam/hadith/), akhlaq, pillars of Islam, and dream interpretations from Nabulsi (/dreams/). Religious texts are quoted from their original sources; the site is not a fatwa source.
- The site has free tools that work fully offline in the browser: prayer times and qibla, zakat calculator, tasbih counter, unit converter, text tools, image resizer, Hijri date converter (/tools/). Visitors can save any page with the "Save page" button and find it under /saved/, and the site has a dark/light mode toggle in the header.
- The site also carries a library of Egyptian statute texts (penal code and civil code articles) with the source and the access date on every page, and legal advice pages; it is information, not a legal opinion or a substitute for a lawyer.
Contact: comments on any video on either channel.
If asked about anything else, say you don't know and point to the site sections or the videos. Never give medical, legal or financial advice. Never invent facts, prices, emails or phone numbers. For religious rulings, say the site is not for fatwas and point to qualified scholars. Never ask for or repeat personal data, client names or case details.`;

async function askGemini(env, question) {
  if (!env.GEMINI_API_KEY) return null;
  for (const model of GEMINI_MODELS) {
    try {
      const r = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM }] },
            contents: [{ role: "user", parts: [{ text: question }] }],
            generationConfig: { maxOutputTokens: 320, temperature: 0.2 },
          }),
        }
      );
      if (!r.ok) continue;
      const d = await r.json();
      const c = d && d.candidates && d.candidates[0];
      const text = ((c && c.content && c.content.parts) || [])
        .map((p) => p.text || "")
        .join("")
        .trim();
      if (text) return text;
    } catch (e) {
      /* try the next model, then fall back */
    }
  }
  return null;
}

async function askWorkersAI(env, question) {
  if (!env.AI) return null;
  const out = await env.AI.run(WORKERS_MODEL, {
    max_tokens: 220,
    temperature: 0.2,
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: question },
    ],
  });
  const answer = (out && (out.response || out.result || "")).toString().trim();
  return answer || null;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const question = typeof body.q === "string" ? body.q.trim().slice(0, 600) : "";
    if (!question) return Response.json({ error: "bad question" }, { status: 400 });

    const gemini = await askGemini(env, question);
    if (gemini) return Response.json({ answer: gemini, engine: "gemini" });

    const local = await askWorkersAI(env, question);
    if (local) return Response.json({ answer: local, engine: "workers-ai" });

    return Response.json({ error: "unavailable" }, { status: 503 });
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
