# Video Level

Tool che analizza un video e classifica il suo livello di consapevolezza secondo
il framework dei **5 livelli di Eugene Schwartz** (Breakthrough Advertising):

1. **Unaware** — il pubblico non sa di avere un problema
2. **Problem Aware** — sa di avere un problema, ignora le soluzioni
3. **Solution Aware** — conosce le soluzioni, non il prodotto
4. **Product Aware** — conosce il prodotto, non è ancora convinto
5. **Most Aware** — pronto a comprare, manca solo l'offerta giusta

## Come funziona

1. L'utente fornisce un input in uno di tre modi:
   - **Link YouTube** → vengono recuperati i sottotitoli (gratis, via `youtube-transcript`)
   - **Carica file** (audio/video) → trascrizione con OpenAI Whisper
   - **Incolla script** → testo usato direttamente
2. Il testo viene inviato a Claude (`claude-sonnet-4-6` di default), che restituisce:
   - Livello dominante + punteggio di confidenza
   - Motivazione e segnali chiave estratti dal video
   - Suggerimenti concreti per spostare il messaggio al livello successivo

## Setup

```bash
npm install
cp .env.example .env.local
# poi modifica .env.local inserendo le tue API key
```

### API key richieste

- **`ANTHROPIC_API_KEY`** (obbligatoria) — necessaria per la classificazione.
  Crea la tua key su https://console.anthropic.com/ → API Keys → Create Key.
  Servono almeno ~$5 di credito in Billing.

- **`OPENAI_API_KEY`** (opzionale) — serve solo se vuoi trascrivere file
  caricati. Se usi solo link YouTube e script incollati, non ti serve.
  Crea la tua key su https://platform.openai.com/api-keys.

### Modello AI (opzionale)

`ANTHROPIC_MODEL` può essere impostata per cambiare modello. Default:
`claude-sonnet-4-6`. Per analisi più sofisticate puoi usare `claude-opus-4-7`.

## Avvio

```bash
npm run dev       # development server su http://localhost:3000
npm run build     # build di produzione
npm run start     # avvia server di produzione
npm run typecheck # solo controllo tipi
```

## Note sui link video

Per ora la tab "Incolla link" supporta solo YouTube. Per **TikTok**,
**Instagram** o **Reels**:

1. Scarica il video con un tool come [yt-dlp](https://github.com/yt-dlp/yt-dlp)
   (`yt-dlp <URL>`) oppure un downloader online
2. Usa la tab "Carica file" per analizzarlo via Whisper

In futuro si può integrare `yt-dlp` come dipendenza server-side per gestire
TikTok/Instagram in modo nativo.

## Architettura

```
src/
  app/
    page.tsx              # UI con tab Link / Upload / Script
    layout.tsx            # layout root
    globals.css           # Tailwind + variabili
    api/
      analyze/route.ts    # POST /api/analyze (multipart o JSON)
  lib/
    schwartz.ts           # prompt + chiamata Claude + parsing JSON
    transcription.ts      # YouTube subtitles + Whisper + script raw
```

Il flusso è: input dell'utente → modulo `transcription` → modulo `schwartz`
(Claude) → JSON tipizzato verso il frontend.

## Limiti noti

- Whisper accetta file fino a 25 MB; per video più lunghi serve compressione
  audio o split.
- I sottotitoli YouTube auto-generati possono essere imprecisi su accenti/gergo.
- La classificazione assegna **un solo livello dominante** (scelta progettuale —
  un video di solito parla a un'audience specifica).
