import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  UserCheck,
  Info,
  Clock,
  BookOpen,
  Activity,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { ChatMessage } from "../types";
import { SentimentTelemetryPanel } from "./SentimentTelemetryPanel";
import { analyzeTextSentiment, useSentimentTelemetry } from "../utils/sentimentStore";

interface ChatTabProps {
  onNavigateToLab: () => void;
  onNavigateToWiki: (query?: string) => void;
}

const TAURUS_LOGO_SRC =
  "/assets/aistudio/1000012441_0_68kn_60537bb9.webp";

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-1",
    role: "assistant",
    content:
      "Olá, bienvenido. Soy Tauros IA, una inteligencia artificial educativa inspirada con devoción en el maestro brasileño Taurus do Brasil (Milton Motta Pellegrinetti, 1925–2009).\n\nQuiero dejar muy claro desde este primer instante que no soy el maestro en persona, sino un sistema creado para honrar su legado y divulgar la ciencia de la hipnosis con verdad, serenidad y respeto. No realizo diagnósticos médicos ni hipnotizo a nadie sin su consentimiento previo.\n\nAquí podemos dialogar sobre la historia, las ondas cerebrales, la sugestión, y desmitificar cualquier duda que tengas. Meu amigo/a, ¿qué tema despierta hoy tu curiosidad?",
    timestamp: "Ahora",
  },
];

const SUGGESTIONS = [
  {
    label: "El grito '¡Duérmase!'",
    query: "¿Por qué tu hijo John Milton utiliza la palabra 'duérmase' en su espectáculo y cuál es la explicación científica detrás de ello?",
  },
  {
    label: "Legado de Taurus do Brasil",
    query: "Cuéntame sobre la trayectoria de Taurus do Brasil (Milton Motta Pellegrinetti) y sus aportes a la hipnosis.",
  },
  {
    label: "¿Qué es la hipnosis?",
    query: "¿Qué ocurre en el cerebro durante un estado de trance o hiperfoco según la neurociencia?",
  },
  {
    label: "Ejercicio de relajación",
    query: "Me gustaría aprender un ejercicio sereno de respiración y concentración consciente.",
  },
  {
    label: "¿Se pierde el control?",
    query: "¿Es verdad que bajo hipnosis una persona pierde el control de su voluntad y revela secretos?",
  },
];

const INLINE_TOKEN_REGEX =
  /(`[^`\n]+`|\*\*\*(?:[^*\n]|\*(?!\*\*))+?\*\*\*|\*\*(?:[^*\n]|\*(?!\*))+?\*\*|__(?:[^_\n]|_(?!_))+?__|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*(?:[^*\s][^*\n]*?[^*\s]|[^*\s])\*|(?:^|(?<=[\s(\["'¿¡]))_(?:[^_\s][^_\n]*?[^_\s]|[^_\s])_(?=$|[\s.,;:!?)\]"']))/;

function renderInlineMarkdown(text: string, keyPrefix = "inline"): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let remaining = text;
  let index = 0;

  while (remaining.length > 0) {
    const match = INLINE_TOKEN_REGEX.exec(remaining);
    if (!match || match.index === undefined) {
      nodes.push(remaining);
      break;
    }

    if (match.index > 0) {
      nodes.push(remaining.slice(0, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${index++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="px-1.5 py-0.5 rounded bg-slate-900/70 text-slate-100 text-[0.85em] font-mono"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("***") && token.endsWith("***")) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-slate-100">
          <em>{renderInlineMarkdown(token.slice(3, -3), tokenKey)}</em>
        </strong>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-slate-100">
          {renderInlineMarkdown(token.slice(2, -2), tokenKey)}
        </strong>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {renderInlineMarkdown(token.slice(1, -1), tokenKey)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={tokenKey}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-slate-100"
          >
            {renderInlineMarkdown(linkMatch[1], tokenKey)}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    remaining = remaining.slice(match.index + token.length);
  }

  return nodes;
}

const MarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^([-*_]){3,}\s*$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-slate-700/60 my-2.5" />);
      i++;
      continue;
    }

    // Headings (# to ######)
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClasses =
        level === 1
          ? "text-base font-bold text-slate-100 mt-3 first:mt-0 mb-1.5"
          : level === 2
          ? "text-[15px] font-bold text-slate-100 mt-3 first:mt-0 mb-1.5"
          : "text-sm font-semibold text-slate-100 mt-2.5 first:mt-0 mb-1";
      blocks.push(
        <div key={`h-${i}`} role="heading" aria-level={level} className={headingClasses}>
          {renderInlineMarkdown(text, `h-${i}`)}
        </div>
      );
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${startIdx}`}
          className="border-l-2 border-slate-600 pl-3 my-2 text-slate-300 italic space-y-1"
        >
          {quoteLines.map((qLine, idx) => (
            <p key={`bq-${startIdx}-${idx}`}>{renderInlineMarkdown(qLine, `bq-${startIdx}-${idx}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list (- , * , + )
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: { indent: number; text: string }[] = [];
      const startIdx = i;
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const match = /^(\s*)[-*+]\s+(.+)$/.exec(lines[i]);
        if (match) {
          items.push({ indent: match[1].length, text: match[2] });
        }
        i++;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="list-disc pl-5 my-2 first:mt-0 last:mb-0 space-y-1">
          {items.map((item, idx) => (
            <li
              key={`ul-${startIdx}-${idx}`}
              className={item.indent >= 2 ? "ml-4" : undefined}
            >
              {renderInlineMarkdown(item.text, `ul-${startIdx}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2) )
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: { indent: number; text: string }[] = [];
      const startIdx = i;
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const match = /^(\s*)\d+[.)]\s+(.+)$/.exec(lines[i]);
        if (match) {
          items.push({ indent: match[1].length, text: match[2] });
        }
        i++;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="list-decimal pl-5 my-2 first:mt-0 last:mb-0 space-y-1">
          {items.map((item, idx) => (
            <li
              key={`ol-${startIdx}-${idx}`}
              className={item.indent >= 2 ? "ml-4" : undefined}
            >
              {renderInlineMarkdown(item.text, `ol-${startIdx}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines until blank line or block syntax)
    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !/^([-*_]){3,}\s*$/.test(lines[i].trim()) &&
      !/^>\s?/.test(lines[i].trim()) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    blocks.push(
      <p key={`p-${startIdx}`} className="my-2 first:mt-0 last:mb-0">
        {paraLines.map((pLine, idx) => (
          <React.Fragment key={`p-${startIdx}-${idx}`}>
            {idx > 0 && <br />}
            {renderInlineMarkdown(pLine, `p-${startIdx}-${idx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
};

export const ChatTab: React.FC<ChatTabProps> = ({ onNavigateToLab, onNavigateToWiki }) => {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userConsented, setUserConsented] = useState(false);
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [showTelemetryPanel, setShowTelemetryPanel] = useState(false);
  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState(false);
  const [sentimentError, setSentimentError] = useState<string | null>(null);

  const telemetry = useSentimentTelemetry();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef<HTMLDivElement>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    // Check if user is asking for an exercise and hasn't consented yet
    const exerciseKeywords = ["ejercicio", "relajación", "hipnotízame", "hipnotizame", "trance", "práctica", "inducir", "duérmeme"];
    const isRequestingExercise = exerciseKeywords.some((kw) => text.toLowerCase().includes(kw));

    if (isRequestingExercise && !userConsented) {
      setShowConsentPrompt(true);
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    setIsLoading(true);

    if (telemetry.osSettings.autoAnalyzeChat) {
      setIsAnalyzingSentiment(true);
      setSentimentError(null);
      analyzeTextSentiment(text, "chat")
        .catch((err: any) => {
          setSentimentError(err?.message || "No se pudo analizar el sentimiento del mensaje.");
        })
        .finally(() => {
          setIsAnalyzingSentiment(false);
        });
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.role, content: m.content })),
          userConsentedToExercise: userConsented,
        }),
      });

      if (!res.ok) {
        throw new Error(`Respuesta no satisfactoria del servidor (${res.status})`);
      }

      const data = await res.json();
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply || "Disculpa, meu amigo, un instante de reflexión. ¿Podrías repetir tu pregunta?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error("Chat error:", err);
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content:
          "Meu amigo, ha ocurrido una breve interrupción en la conexión. Recuerda que siempre puedes consultar nuestro archivo histórico en la pestaña Historia & Taurus do Brasil o formular tu pregunta nuevamente con calma.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const playSpeech = async (msg: ChatMessage) => {
    if (currentlyPlayingId === msg.id) {
      // Stop current playback
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setCurrentlyPlayingId(null);
      return;
    }

    // Stop any existing playback
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setCurrentlyPlayingId(msg.id);

    try {
      // Call TTS endpoint
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: msg.content }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
          currentAudioRef.current = audio;
          audio.onended = () => {
            setCurrentlyPlayingId(null);
            currentAudioRef.current = null;
          };
          audio.onerror = () => {
            fallbackWebSpeech(msg.content);
          };
          await audio.play();
          return;
        }
      }
      // If server TTS failed or not configured, fallback gracefully to browser Web Speech API
      fallbackWebSpeech(msg.content);
    } catch (e) {
      console.warn("TTS error, falling back to Web Speech:", e);
      fallbackWebSpeech(msg.content);
    }
  };

  const fallbackWebSpeech = (text: string) => {
    if (!("speechSynthesis" in window)) {
      setCurrentlyPlayingId(null);
      return;
    }
    const cleanText = text.replace(/[\n*#_]/g, " ").slice(0, 400);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "es-ES";
    utterance.rate = 0.88; // Calm and paced
    utterance.pitch = 0.95;
    utterance.onend = () => setCurrentlyPlayingId(null);
    utterance.onerror = () => setCurrentlyPlayingId(null);
    window.speechSynthesis.speak(utterance);
  };

  const handleConsentToggle = (accepted: boolean) => {
    setUserConsented(accepted);
    setShowConsentPrompt(false);
    if (accepted) {
      const confirmNotice: ChatMessage = {
        id: `sys-${Date.now()}`,
        role: "assistant",
        content:
          "✓ Consentimiento consciente registrado. Me alegra tu confianza, meu amigo. Recuerda la regla fundamental: tú tienes el mando absoluto. Si en cualquier momento deseas parar, solo abre los ojos o di 'detener'. ¿Listo para dar el primer paso hacia una respiración serena?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, confirmNotice]);
    } else {
      const declineNotice: ChatMessage = {
        id: `sys-${Date.now()}`,
        role: "assistant",
        content:
          "Comprendo y respeto totalmente tu decisión. Mantendremos nuestro intercambio estrictamente en el plano teórico e histórico. ¿Qué otro aspecto te gustaría investigar?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, declineNotice]);
    }
  };

  const latestEntry = telemetry.entries[0];
  const unacknowledgedCount = telemetry.activeAlerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col h-[calc(100vh-140px)] max-h-[850px] bg-slate-900/60 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md overflow-hidden">
      {/* Header Banner */}
      <div className="relative overflow-hidden px-5 py-3.5 bg-slate-950/85 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.14]"
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="relative">
            <img
              src={TAURUS_LOGO_SRC}
              alt="TAURUS IA DIGITAL"
              className="w-10 h-10 aspect-square rounded-xl object-cover object-center border border-[#00ffcc]/45 bg-black shadow-md shadow-emerald-500/20"
            />
            <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-slate-100 text-sm md:text-base flex items-center gap-1.5 font-['Plus_Jakarta_Sans']">
                Tauros IA
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Voz Educativa
                </span>
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Inspirado en Taurus do Brasil • Explica sin hipnotizar sin permiso
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs flex-wrap">
          <button
            type="button"
            onClick={() => {
              const next = !showTelemetryPanel;
              setShowTelemetryPanel(next);
              if (next) {
                setTimeout(() => {
                  telemetryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                }, 80);
              }
            }}
            className={`px-3 py-1 rounded-full border flex items-center gap-1.5 transition-colors font-['JetBrains_Mono',monospace] text-[11px] bg-[#05080d] ${
              unacknowledgedCount > 0 || latestEntry?.polarity === "NEGATIVO"
                ? "border-[#ff2e9d]/50 text-[#ff2e9d]"
                : "border-[#00ffcc]/35 text-[#00ffcc]"
            }`}
            title="Ver métricas de sentimiento 128-bit y respaldo JSON SHA-256"
          >
            <Activity className={`w-3.5 h-3.5 ${isAnalyzingSentiment ? "animate-pulse" : ""}`} />
            <span>
              {isAnalyzingSentiment
                ? "Analizando..."
                : latestEntry
                ? `${latestEntry.emotionTag} ${latestEntry.confidence}%`
                : "Pulso 128-bit"}
            </span>
            {unacknowledgedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#ff2e9d] text-white text-[10px] font-bold">
                {unacknowledgedCount}
              </span>
            )}
            {showTelemetryPanel ? (
              <ChevronUp className="w-3.5 h-3.5 opacity-75" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            )}
          </button>

          <div
            className={`px-3 py-1 rounded-full border flex items-center gap-1.5 transition-colors ${
              userConsented
                ? "bg-emerald-950/40 text-emerald-300 border-emerald-600/50"
                : "bg-slate-800/60 text-slate-400 border-slate-700/60"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{userConsented ? "Consentimiento Activo" : "Modo Explicativo Puro"}</span>
          </div>
          <button
            onClick={() => {
              setMessages(INITIAL_MESSAGES);
              setUserConsented(false);
              setShowConsentPrompt(false);
            }}
            title="Reiniciar diálogo"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Consent Callout Alert if prompted */}
      {showConsentPrompt && (
        <div className="bg-amber-950/40 border-b border-amber-500/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-200 text-xs animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-100">Protocolo de Consentimiento Consciente</p>
              <p className="text-amber-300/80 mt-0.5">
                Para cualquier ejercicio guiado de respiración o relajación, es indispensable tu confirmación voluntaria. Puedes pausar o parar en cualquier momento que tú decidas.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleConsentToggle(true)}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg shadow-sm transition-colors text-xs"
            >
              Sí, acepto voluntariamente
            </button>
            <button
              onClick={() => handleConsentToggle(false)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors text-xs"
            >
              Solo teoría
            </button>
          </div>
        </div>
      )}

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isAudioPlaying = currentlyPlayingId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 max-w-3xl ${
                isUser ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              {!isUser && (
                <img
                  src={TAURUS_LOGO_SRC}
                  alt="Tauros IA"
                  className="w-8 h-8 aspect-square rounded-lg object-cover object-center border border-[#00ffcc]/40 bg-black shrink-0 shadow-sm mt-1"
                />
              )}
              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 text-xs font-medium shrink-0 mt-1">
                  Tú
                </div>
              )}

              <div
                className={`group relative rounded-2xl p-4 text-sm leading-relaxed ${
                  isUser
                    ? "bg-amber-500 text-slate-950 font-medium rounded-tr-sm shadow-md shadow-amber-500/10"
                    : "bg-slate-800/80 text-slate-200 border border-slate-700/60 rounded-tl-sm shadow-md"
                }`}
              >
                {isUser ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <MarkdownContent content={msg.content} />
                )}

                <div
                  className={`flex items-center justify-between gap-3 mt-2.5 pt-2 border-t text-[11px] ${
                    isUser
                      ? "border-amber-600/30 text-amber-950/70"
                      : "border-slate-700/50 text-slate-400"
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {msg.timestamp}
                  </span>

                  {!isUser && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => playSpeech(msg)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                          isAudioPlaying
                            ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                            : "hover:bg-slate-700 text-slate-300"
                        }`}
                        title="Escuchar respuesta con voz serena"
                      >
                        {isAudioPlaying ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                            <span>Pausar voz</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Escuchar</span>
                          </>
                        )}
                      </button>

                      {msg.content.toLowerCase().includes("duérmase") && (
                        <span
                          title="Explicado como técnica histórica teatral de John Milton, no como mandato."
                          className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] border border-amber-500/20"
                        >
                          Histórico
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3 max-w-xl mr-auto">
            <img
              src={TAURUS_LOGO_SRC}
              alt="Tauros IA"
              className="w-8 h-8 aspect-square rounded-lg object-cover object-center border border-[#00ffcc]/40 bg-black shrink-0 animate-pulse"
            />
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-2xl rounded-tl-sm p-4 text-xs text-slate-400 flex items-center gap-2 shadow-md">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>Tauros IA está reflexionando con calma brasileña...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestion Pills */}
      <div className="relative overflow-hidden px-4 py-2 bg-slate-950/75 border-t border-slate-800/60">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.11]"
        />
        <div className="relative z-10 overflow-x-auto flex items-center gap-2 scrollbar-none">
          <span className="text-[11px] text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" />
            Preguntas sugeridas:
          </span>
          {SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(s.query)}
              disabled={isLoading}
              className="text-xs shrink-0 px-3 py-1 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-amber-200 border border-slate-700/80 transition-all hover:border-amber-500/40 disabled:opacity-50"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <div className="relative overflow-hidden p-4 bg-slate-950/90 border-t border-slate-800">
        <img
          src={TAURUS_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.12]"
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative z-10 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregúntale a Tauros IA sobre hipnosis, historia de Taurus do Brasil, John Milton..."
              disabled={isLoading}
              className="w-full bg-slate-900 border border-slate-700/80 focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/40 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-4 py-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold rounded-xl transition-all shadow-md shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-semibold">Enviar</span>
          </button>
        </form>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mt-2.5 text-[11px] text-slate-400 px-1">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Marco ético: No diagnóstico médico • Consentimiento previo requerido para ejercicios.</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const next = !showTelemetryPanel;
                setShowTelemetryPanel(next);
                if (next) {
                  setTimeout(() => {
                    telemetryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                  }, 80);
                }
              }}
              className="text-[#00ffcc]/80 hover:text-[#00ffcc] font-['JetBrains_Mono',monospace] flex items-center gap-1"
            >
              <Activity className="w-3 h-3" />
              <span>{showTelemetryPanel ? "Ocultar métricas 128-bit" : "Métricas y respaldo JSON"}</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToLab}
              className="text-amber-400/80 hover:text-amber-300 underline underline-offset-2 flex items-center gap-1"
            >
              Laboratorio de relajación consciente →
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Integrated 128-bit Neon Sentiment & SHA-256 JSON Backup Section */}
    {showTelemetryPanel && (
      <div ref={telemetryRef}>
        <SentimentTelemetryPanel
          defaultSource="chat"
          isAnalyzingExternal={isAnalyzingSentiment}
          externalError={sentimentError}
          onDismissExternalError={() => setSentimentError(null)}
          onNavigateToLab={onNavigateToLab}
          onClose={() => setShowTelemetryPanel(false)}
          headingLabel="Pulso Emocional 128-Bit · Diálogo & Respaldo"
        />
      </div>
    )}
    </div>
  );
};
