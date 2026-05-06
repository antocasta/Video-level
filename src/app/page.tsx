"use client";

import { useState } from "react";
import {
  SCHWARTZ_LEVELS,
  SCHWARTZ_LEVEL_LABELS,
  type SchwartzAnalysis,
  type SchwartzLevel,
} from "@/lib/schwartz";
import type { TranscriptionResult } from "@/lib/transcription";

type Tab = "link" | "upload" | "script";

interface AnalyzeResponse {
  transcription: TranscriptionResult;
  analysis: SchwartzAnalysis;
}

const TAB_LABELS: Record<Tab, string> = {
  link: "Incolla link",
  upload: "Carica file",
  script: "Incolla script",
};

const LEVEL_DESCRIPTIONS: Record<SchwartzLevel, string> = {
  unaware:
    "Il pubblico non sa di avere un problema. L'apertura usa storie, fatti shock o trend.",
  problem_aware:
    "Il pubblico sente un dolore o frustrazione, ma non conosce soluzioni. Il copy agita il problema.",
  solution_aware:
    "Il pubblico sa che esistono soluzioni, ma non il tuo prodotto. Il copy posiziona un metodo specifico.",
  product_aware:
    "Il pubblico conosce il prodotto ma non è ancora convinto. Il copy mostra prove, recensioni, garanzie.",
  most_aware:
    "Il pubblico conosce e si fida. Il copy spinge sull'offerta: prezzo, urgenza, bonus.",
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("link");
  const [url, setUrl] = useState("");
  const [script, setScript] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      let res: Response;

      if (tab === "upload") {
        if (!file) {
          throw new Error("Seleziona un file video o audio.");
        }
        const fd = new FormData();
        fd.append("kind", "upload");
        fd.append("file", file);
        res = await fetch("/api/analyze", { method: "POST", body: fd });
      } else if (tab === "link") {
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "link", url }),
        });
      } else {
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "script", script }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Errore HTTP ${res.status}`);
      }
      setResult(data as AnalyzeResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore sconosciuto.");
    } finally {
      setLoading(false);
    }
  }

  const canSubmit =
    !loading &&
    ((tab === "link" && url.trim().length > 0) ||
      (tab === "upload" && file !== null) ||
      (tab === "script" && script.trim().length > 0));

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Video Level
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Analizza un video e scopri a quale dei{" "}
          <span className="font-semibold">5 livelli di consapevolezza di Eugene Schwartz</span>{" "}
          parla il tuo messaggio.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900">
          {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                tab === t
                  ? "bg-white text-brand-700 shadow-sm dark:bg-gray-800 dark:text-brand-100"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {tab === "link" && (
          <div>
            <label className="block text-sm font-medium mb-1">
              URL YouTube
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900"
            />
            <p className="mt-1 text-xs text-gray-500">
              Solo YouTube per ora. Per TikTok/Instagram, scarica il file e usa "Carica file".
            </p>
          </div>
        )}

        {tab === "upload" && (
          <div>
            <label className="block text-sm font-medium mb-1">
              File video o audio
            </label>
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-brand-700"
            />
            <p className="mt-1 text-xs text-gray-500">
              Trascrizione tramite OpenAI Whisper. Limite consigliato: 25 MB.
            </p>
          </div>
        )}

        {tab === "script" && (
          <div>
            <label className="block text-sm font-medium mb-1">
              Script del video
            </label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              rows={10}
              placeholder="Incolla qui il copione completo del video..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Analizzo..." : "Analizza"}
        </button>
      </form>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <strong>Errore:</strong> {error}
        </div>
      )}

      {result && <ResultPanel result={result} />}
    </main>
  );
}

function ResultPanel({ result }: { result: AnalyzeResponse }) {
  const { analysis, transcription } = result;

  return (
    <section className="mt-10 space-y-6">
      <div className="rounded-xl border border-brand-100 bg-brand-50 p-6 dark:border-brand-700 dark:bg-brand-700/10">
        <p className="text-xs font-medium uppercase tracking-wider text-brand-700 dark:text-brand-100">
          Livello di consapevolezza dominante
        </p>
        <div className="mt-2 flex items-baseline gap-3">
          <h2 className="text-3xl font-bold text-brand-700 dark:text-brand-100">
            {analysis.level_label}
          </h2>
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
            confidenza {analysis.confidence}%
          </span>
        </div>
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
          {LEVEL_DESCRIPTIONS[analysis.level]}
        </p>
      </div>

      <LevelLadder current={analysis.level} target={analysis.improvement_suggestions.target_level} />

      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
          Motivazione
        </h3>
        <p className="mt-2 text-sm leading-relaxed">{analysis.reasoning}</p>

        {analysis.key_signals.length > 0 && (
          <>
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-gray-500">
              Segnali chiave dal video
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {analysis.key_signals.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-brand-500">·</span>
                  <span className="italic">"{s}"</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
          Suggerimenti di miglioramento
        </h3>
        <p className="mt-1 text-xs text-gray-500">
          Per spostare il messaggio verso{" "}
          <strong className="text-brand-600 dark:text-brand-100">
            {analysis.improvement_suggestions.target_level_label}
          </strong>
        </p>
        <ol className="mt-3 space-y-2 text-sm">
          {analysis.improvement_suggestions.suggestions.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>

      <details className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <summary className="cursor-pointer text-sm font-semibold uppercase tracking-wider text-gray-500">
          Trascrizione utilizzata ({transcription.method.replace("_", " ")})
        </summary>
        <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
          {transcription.text}
        </p>
      </details>
    </section>
  );
}

function LevelLadder({
  current,
  target,
}: {
  current: SchwartzLevel;
  target: SchwartzLevel;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="grid grid-cols-5 gap-2">
        {SCHWARTZ_LEVELS.map((l, i) => {
          const isCurrent = l === current;
          const isTarget = l === target && l !== current;
          return (
            <div
              key={l}
              className={`rounded-lg border px-2 py-3 text-center text-xs ${
                isCurrent
                  ? "border-brand-500 bg-brand-100 font-bold text-brand-700 dark:bg-brand-700/30 dark:text-brand-100"
                  : isTarget
                    ? "border-dashed border-brand-400 text-brand-600"
                    : "border-gray-200 text-gray-500 dark:border-gray-700"
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-70">
                {i + 1}
              </div>
              <div className="mt-1">{SCHWARTZ_LEVEL_LABELS[l]}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
