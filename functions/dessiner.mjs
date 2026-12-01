// Fonction Netlify (v2) : POST /api/dessiner — dessine UN souvenir avec Leonardo Phoenix sur Cloudflare Workers AI.
// La clé reste ici (variables d'environnement Netlify : CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID).
// Interrupteur : DESSIN_OFF=1 désactive la génération. Plafond : config.rateLimit ci-dessous + 10 000 neurones gratuits par jour côté Cloudflare.
// Le client n'envoie QUE la scène (en anglais) et le nom d'un style : les consignes de style, de format et de négatif sont ici.
const MODEL = '@cf/leonardo/phoenix-1.0';
const TAIL = ' Small simple figures with gentle faces, never photorealistic. A single small round vignette, centred, its edges fading softly into blank paper, generous empty margins around it. No text, no letters, no numbers, no border, no frame.';
const PORTRAIT = ' One full-body character, centered alone, facing the viewer on blank paper, gentle natural expression, delicate storybook illustration, enough negative space around the body. No text, no letters, no numbers, no border, no frame.';
const NEG_BASE = 'caption, handwriting, date, title, painting on canvas, photograph, 3d render, text, letters, numbers, border, frame, signature, extra people, duplicate, watermark';
const MONO = 'colour, color, pink, red, blue, yellow, green, orange, purple, brown';
export const STYLES = {
  crayon: { mono: true, p: 'Very fine graphite pencil drawing on off-white sketchbook paper, completely uncoloured (no colour anywhere, not even on clothes, everything in soft greys of graphite): delicate thin light grey pencil lines, never heavy black outlines, light hatching and cross-hatching, soft smudged shading, slightly wobbly imperfect strokes with visible pencil pressure, fine paper grain, truly handmade, never digital.', n: 'painting, watercolor, black ink, heavy outlines, thick lines' },
  trait: { mono: true, p: 'Minimalist black and white line art on plain white paper: fine black ink lines only, no colour, no shading, lots of white space.', n: 'painting, watercolor, grey shading, hatching' },
  carte: { p: 'Soft antique map illustration: fine sepia ink linework with gentle watercolor washes in muted sage green, dusty rose, faded teal and warm ochre, on warm parchment paper.', n: 'photorealistic, saturated colours, black heavy outlines' },
  aquarelle: { p: 'Loose luminous watercolor painting: soft wet-on-wet washes, visible paper grain, light pencil underdrawing, fresh pastel colours with luminous whites, on white watercolor paper.', n: 'black heavy outlines, photorealistic' },
  bd: { p: 'Realistic European "ligne claire" comic illustration in full colour: clean confident black ink outlines, flat vivid colours with simple cel shading, on a light cream background, no speech bubbles.', n: 'photorealistic, painting' },
  enfant: { p: "Children's picture book illustration: rounded cute shapes, coloured pencil and gouache texture, warm cheerful colours, gentle hatching, on a soft cream background.", n: 'photorealistic, dark, scary' },
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

export default async (req, ctx, env = process.env) => {
  if (req.method !== 'POST') return json({ error: 'POST uniquement' }, 405);
  if (env.DESSIN_OFF) return json({ error: 'La génération de dessins est momentanément fermée.' }, 503);
  const token = env.CLOUDFLARE_API_TOKEN, account = env.CLOUDFLARE_ACCOUNT_ID;
  if (!token || !account) return json({ error: 'Génération non configurée.' }, 503);
  const origin = req.headers.get('origin'), allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allowed.length && origin && !allowed.includes(origin)) return json({ error: 'Origine refusée.' }, 403);
  let b; try { b = await req.json(); } catch { return json({ error: 'JSON invalide.' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'Demande invalide.' }, 400);
  const scene = typeof b.scene === 'string' ? b.scene.replace(/\s+/g, ' ').trim() : '';
  const st = Object.hasOwn(STYLES, b.style) ? STYLES[b.style] : null;
  if (scene.length < 10 || scene.length > 1400 || !st) return json({ error: 'Demande invalide.' }, 400);
  const body = { prompt: `${st.p} ${scene}${b.kind === 'portrait' ? PORTRAIT : TAIL}`, width: 768, height: 768, num_steps: 28, guidance: 7, negative_prompt: [NEG_BASE, st.mono && MONO, st.n].filter(Boolean).join(', ') };
  if (Number.isInteger(b.seed)) body.seed = b.seed;
  let r;
  try {
    r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(24000) });
  } catch { return json({ error: 'Le dessinateur met trop de temps. Réessayez.' }, 504); }
  if (r.status === 429) return json({ error: 'Beaucoup de demandes aujourd\'hui : réessayez plus tard.' }, 429);
  if (!r.ok) return json({ error: 'Le dessin n\'a pas pu être fait.' }, 502);
  const ct = r.headers.get('content-type') || '';
  if (ct.includes('json')) { // certaines versions renvoient { result: { image: base64 } }
    const j = await r.json().catch(() => ({})), img = j.result?.image;
    if (!img) return json({ error: 'Réponse inattendue.' }, 502);
    return new Response(Uint8Array.from(atob(img), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store' } });
  }
  return new Response(r.body, { headers: { 'content-type': ct || 'image/jpeg', 'cache-control': 'no-store' } });
};
export const config = { path: '/api/dessiner', rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
