# Génère les 3 scènes de test avec Gemini, une par appel. Lancer depuis la racine du dépôt : python3 tests-ia/generer.py
# Clé lue dans GEMINI_API_KEY (jamais écrite). Une scène déjà présente dans tests-ia/resultats/ n'est jamais relancée.
import json, os, sys, base64, urllib.request, urllib.error
MODEL = "gemini-3-pro-image"
R = "tests-ia/references/"
STYLE = "Soft antique map illustration style: hand-drawn fine sepia ink linework with gentle watercolor washes in muted sage green, dusty rose, faded teal and warm ochre, plain parchment background, subject centered and small like a map ornament, small simple stylised characters with minimal faces, never photorealistic, no text, no letters, no numbers."
CHARS = ("Characters (keep exactly the same look in every scene): "
 "Léa: a 3-month-old baby girl, fair skin, a few brown hairs, pink onesie. "
 "Maman: a woman of about 35, long chestnut hair, round glasses, blue sweater, grey trousers. "
 "Papa: a man of about 38, short brown hair, beard, glasses, grey sweater, brown trousers.")
REFS = ("Reference images: image 1 and image 2 show our illustration style (match their linework, colours and parchment background); "
 "image 3 is Léa, image 4 is Maman, image 5 is Papa (match their hair, glasses, beard and clothing colours).")
SCENES = {
 "a-berceau": "Scene: Maman holds baby Léa in her arms, standing in front of a wooden cradle. Only these two people.",
 "b-chapelle": "Scene: Papa and Maman standing side by side in front of a small chapel, Léa held in Papa's arms. Exactly three people.",
 "c-maison": "Scene: Papa, Maman and Léa (held in Maman's arms) in front of a small yellow house. Exactly three people.",
}
imgs = ["style-berceau", "style-maison", "perso-lea", "perso-maman", "perso-papa"]
parts_img = [{"inline_data": {"mime_type": "image/png", "data": base64.b64encode(open(R + i + ".png", "rb").read()).decode()}} for i in imgs]
log = json.load(open("tests-ia/resultats.json")) if os.path.exists("tests-ia/resultats.json") else {}
for k, scene in SCENES.items():
    out = f"tests-ia/resultats/{k}.png"
    if any(os.path.exists(out[:-3] + e) for e in ("png", "jpg")): print("déjà fait", k); continue
    prompt = "\n".join([STYLE, CHARS, REFS, scene, "Square image, single small vignette centred on plain parchment."])
    body = {"contents": [{"role": "user", "parts": parts_img + [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1", "imageSize": "1K"}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        print("ERREUR", k, e.code, e.read().decode()[:800]); sys.exit(1)
    got = None
    for c in d.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            if "inlineData" in p: got = p["inlineData"]
    if not got:
        print("PAS D'IMAGE", k, json.dumps(d)[:800]); sys.exit(1)
    os.makedirs("tests-ia/resultats", exist_ok=True)
    ext = "png" if "png" in got["mimeType"] else "jpg"
    out = f"tests-ia/resultats/{k}.{ext}"
    open(out, "wb").write(base64.b64decode(got["data"]))
    log[k] = {"model": MODEL, "prompt": prompt, "references": imgs, "fichier": out, "usage": d.get("usageMetadata"), "modelVersion": d.get("modelVersion")}
    json.dump(log, open("tests-ia/resultats.json", "w"), ensure_ascii=False, indent=2)
    print("OK", k, out, d.get("usageMetadata"))
