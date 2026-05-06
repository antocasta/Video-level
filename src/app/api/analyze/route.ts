import { NextRequest, NextResponse } from "next/server";
import { classifyScript } from "@/lib/schwartz";
import {
  fetchYoutubeTranscript,
  fromRawScript,
  transcribeWithWhisper,
  detectYoutubeId,
  type TranscriptionResult,
} from "@/lib/transcription";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    let transcription: TranscriptionResult;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const kind = String(form.get("kind") || "");

      if (kind === "upload") {
        const file = form.get("file");
        if (!(file instanceof File)) {
          return NextResponse.json(
            { error: "Nessun file ricevuto." },
            { status: 400 }
          );
        }
        transcription = await transcribeWithWhisper(file, file.name);
      } else if (kind === "link") {
        const url = String(form.get("url") || "").trim();
        if (!url) {
          return NextResponse.json({ error: "URL mancante." }, { status: 400 });
        }
        if (!detectYoutubeId(url)) {
          return NextResponse.json(
            {
              error:
                "Per ora sono supportati solo link YouTube. Per TikTok/Instagram, scarica il file e usa la tab 'Carica file'.",
            },
            { status: 400 }
          );
        }
        transcription = await fetchYoutubeTranscript(url);
      } else if (kind === "script") {
        const script = String(form.get("script") || "");
        transcription = fromRawScript(script);
      } else {
        return NextResponse.json(
          { error: `Tipo input sconosciuto: ${kind}` },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json().catch(() => ({}));
      const kind: string = body.kind;

      if (kind === "link") {
        const url = String(body.url || "").trim();
        if (!detectYoutubeId(url)) {
          return NextResponse.json(
            {
              error:
                "Per ora sono supportati solo link YouTube. Per TikTok/Instagram, scarica il file e usa la tab 'Carica file'.",
            },
            { status: 400 }
          );
        }
        transcription = await fetchYoutubeTranscript(url);
      } else if (kind === "script") {
        transcription = fromRawScript(String(body.script || ""));
      } else {
        return NextResponse.json(
          { error: `Tipo input sconosciuto: ${kind}` },
          { status: 400 }
        );
      }
    }

    if (transcription.text.length < 30) {
      return NextResponse.json(
        {
          error:
            "Lo script trascritto è troppo breve per essere classificato in modo affidabile (meno di 30 caratteri).",
        },
        { status: 400 }
      );
    }

    const analysis = await classifyScript(transcription.text);

    return NextResponse.json({
      transcription,
      analysis,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore sconosciuto.";
    console.error("[/api/analyze]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
