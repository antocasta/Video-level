import OpenAI from "openai";
import { YoutubeTranscript } from "youtube-transcript";

export type SourceKind = "script" | "link" | "upload";

export interface TranscriptionResult {
  text: string;
  source: SourceKind;
  source_detail: string;
  method: "raw_script" | "youtube_subtitles" | "whisper";
}

const YOUTUBE_REGEX =
  /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function detectYoutubeId(url: string): string | null {
  const match = url.match(YOUTUBE_REGEX);
  return match ? match[1] : null;
}

export async function fetchYoutubeTranscript(url: string): Promise<TranscriptionResult> {
  const id = detectYoutubeId(url);
  if (!id) {
    throw new Error("URL YouTube non valido.");
  }
  let entries;
  try {
    entries = await YoutubeTranscript.fetchTranscript(id, { lang: "it" }).catch(() =>
      YoutubeTranscript.fetchTranscript(id)
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Impossibile recuperare i sottotitoli da YouTube: ${msg}. Il video potrebbe non avere sottotitoli disponibili.`
    );
  }
  const text = entries.map((e) => e.text).join(" ").replace(/\s+/g, " ").trim();
  if (!text) {
    throw new Error("I sottotitoli YouTube sono vuoti.");
  }
  return {
    text,
    source: "link",
    source_detail: `YouTube · ${id}`,
    method: "youtube_subtitles",
  };
}

export async function transcribeWithWhisper(
  file: File,
  sourceDetail: string
): Promise<TranscriptionResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY non configurata. Serve per trascrivere file caricati o video non-YouTube. Aggiungila a .env.local."
    );
  }
  const client = new OpenAI({ apiKey });

  const transcription = await client.audio.transcriptions.create({
    file,
    model: "whisper-1",
    response_format: "text",
  });

  const text = (typeof transcription === "string" ? transcription : "").trim();
  if (!text) {
    throw new Error("Whisper ha restituito una trascrizione vuota.");
  }

  return {
    text,
    source: "upload",
    source_detail: sourceDetail,
    method: "whisper",
  };
}

export function fromRawScript(script: string): TranscriptionResult {
  const text = script.trim();
  if (!text) {
    throw new Error("Lo script è vuoto.");
  }
  return {
    text,
    source: "script",
    source_detail: "Script incollato",
    method: "raw_script",
  };
}
