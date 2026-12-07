import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Mic,
  MicOff,
  PhoneOff,
  SendHorizontal,
  Trash2,
  Volume2,
} from "lucide-react";
import { AcousticWaveform, type VoiceActivityState } from "./components/AcousticWaveform";
import { ExecutiveDossier } from "./components/ExecutiveDossier";
import {
  CANDIDATE_PROFILE,
  FEATURED_MALE_VOICES,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
  type VoiceOption,
} from "./data/dossier";
import { useLiveVoiceSession } from "./hooks/useLiveVoiceSession";

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getStatusLabel(state: VoiceActivityState): string {
  switch (state) {
    case "connecting":
      return "Connecting session…";
    case "listening":
      return "Listening";
    case "speaking":
      return "Worry speaking";
    case "muted":
      return "Microphone muted";
    case "error":
      return "Session unavailable";
    default:
      return "Ready";
  }
}

export default function App() {
  const {
    language,
    voice,
    activityState,
    isMuted,
    errorMessage,
    transcript,
    durationSeconds,
    inputLevelRef,
    outputLevelRef,
    startSession,
    endSession,
    toggleMute,
    changeLanguage,
    changeVoice,
    sendTextPrompt,
    clearTranscript,
    clearError,
  } = useLiveVoiceSession();

  const [voices, setVoices] = useState<VoiceOption[]>(FEATURED_MALE_VOICES);
  const [voicesLoading, setVoicesLoading] = useState<boolean>(true);
  const [healthWarning, setHealthWarning] = useState<string | null>(null);
  const [textInput, setTextInput] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  const ledgerScrollRef = useRef<HTMLDivElement | null>(null);

  const isSessionActive =
    activityState === "connecting" ||
    activityState === "listening" ||
    activityState === "speaking" ||
    activityState === "muted";

  const activeLanguageOption = useMemo(
    () =>
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ??
      SUPPORTED_LANGUAGES[0],
    [language]
  );

  const activeVoiceOption = useMemo(
    () => voices.find((v) => v.id === voice) ?? FEATURED_MALE_VOICES[0],
    [voices, voice]
  );

  // Check server health & load available male prebuilt voices
  useEffect(() => {
    let cancelled = false;

    async function loadServerData() {
      try {
        const healthRes = await fetch("/api/health");
        if (healthRes.ok) {
          const healthData = (await healthRes.json()) as {
            ok?: boolean;
            hasApiKey?: boolean;
          };
          if (!cancelled && healthData.hasApiKey === false) {
            setHealthWarning(
              "Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable live voice."
            );
          }
        }
      } catch {
        // Ignore transient health check errors
      }

      try {
        const voicesRes = await fetch("/api/voices");
        if (voicesRes.ok) {
          const data = (await voicesRes.json()) as { voices?: VoiceOption[] };
          if (!cancelled && Array.isArray(data.voices) && data.voices.length > 0) {
            const featuredIds = new Set(FEATURED_MALE_VOICES.map((v) => v.id));
            const merged = [...FEATURED_MALE_VOICES];
            for (const fetchedVoice of data.voices) {
              if (!featuredIds.has(fetchedVoice.id)) {
                merged.push(fetchedVoice);
              } else {
                const idx = merged.findIndex((m) => m.id === fetchedVoice.id);
                if (idx >= 0 && fetchedVoice.description) {
                  merged[idx] = {
                    ...merged[idx],
                    accent: fetchedVoice.accent || merged[idx].accent,
                  };
                }
              }
            }
            setVoices(merged);
          }
        }
      } catch {
        // Keep FEATURED_MALE_VOICES fallback
      } finally {
        if (!cancelled) {
          setVoicesLoading(false);
        }
      }
    }

    loadServerData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-scroll transcript ledger smoothly when new messages arrive
  useEffect(() => {
    const container = ledgerScrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [transcript]);

  const handlePrimarySessionToggle = () => {
    if (isSessionActive) {
      endSession();
    } else {
      startSession();
    }
  };

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const prompt = textInput;
    setTextInput("");
    sendTextPrompt(prompt);
  };

  const handleCopyTranscript = async () => {
    if (transcript.length === 0) return;
    const formatted = transcript
      .map(
        (entry) =>
          `[${entry.timestamp}] ${entry.speaker === "user" ? "You" : "Worry"}: ${entry.text}`
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleLanguageGreet = (langCode: SupportedLanguage) => {
    changeLanguage(langCode);
    const target = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
    const prompt = target
      ? `Please greet me naturally in ${target.englishName} and briefly offer to introduce Raphaël Lacroix.`
      : "Please greet me briefly.";

    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
    if (isSessionActive) {
      sendTextPrompt(prompt);
    } else {
      startSession({ language: langCode, voice, initialPrompt: prompt });
    }
  };

  const handleDossierPrompt = (prompt: string) => {
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
    sendTextPrompt(prompt);
  };

  const combinedError = errorMessage || healthWarning;

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#1C1917] flex flex-col">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#E5DFD3]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#studio"
            className="font-serif text-2xl font-medium tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Worry
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#studio"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Voice Studio
            </a>
            <a
              href="#transcript"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Transcript
            </a>
            <a
              href="#languages"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#dossier"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Executive Dossier
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrimarySessionToggle}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isSessionActive
                  ? "bg-[#1C1917] text-[#FAF7F0] hover:bg-[#292524]"
                  : "bg-[#1E3A5F] text-white hover:bg-[#162C49]"
              }`}
            >
              {isSessionActive ? "End Session" : "Start Session"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6">
        {/* Inline Alert Banner (only when API key missing or session error occurs) */}
        {combinedError && (
          <div
            role="alert"
            className="mt-6 flex items-start justify-between gap-4 px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{combinedError}</span>
            </div>
            {errorMessage && (
              <button
                type="button"
                onClick={clearError}
                className="text-xs font-medium underline underline-offset-2 shrink-0 whitespace-nowrap"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Above-the-Fold Voice Studio */}
        <section
          id="studio"
          className="pt-10 pb-16 sm:pt-14 sm:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch"
        >
          {/* Left Column: Acoustic Voice Console */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-3">
                <span>Multilingual Male Voice Assistant</span>
                <span aria-hidden="true">·</span>
                <span>English, French, Spanish, Portuguese & Korean</span>
              </div>

              <h1 className="font-serif text-[clamp(2.25rem,3.9vw,3.5rem)] font-medium leading-[1.06] tracking-tight text-[#1C1917] text-balance">
                Measured clarity across five languages.
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
                Speak directly with Worry in real time or type a question below. Briefed
                on {CANDIDATE_PROFILE.fullName}&apos;s executive and academic profile, Worry
                conducts multilingual interviews, briefings, and introductions with natural
                vocal composure.
              </p>
            </div>

            {/* Interactive 5-Language Switcher */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#57534E]">
                  Active Session Language
                </span>
                <span className="text-xs text-[#78716C]">
                  {activeLanguageOption.localeHint}
                </span>
              </div>
              <div
                role="tablist"
                aria-label="Session language"
                className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3EFE6] border border-[#E5DFD3] rounded-xl"
              >
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const selected = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => changeLanguage(lang.code)}
                      className={`flex-1 min-w-[84px] px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? "bg-white text-[#1C1917] shadow-xs border border-[#E5DFD3]/80"
                          : "text-[#57534E] hover:text-[#1C1917]"
                      }`}
                    >
                      {lang.nativeName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Acoustic Stage Container */}
            <div className="bg-[#F3EFE6]/70 border border-[#E5DFD3] rounded-xl p-6 space-y-5">
              {/* Session Telemetry & Voice Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5DFD3]">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[#1C1917]">
                  {(activityState === "listening" || activityState === "speaking") && (
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full ${
                        activityState === "speaking" ? "bg-[#1E3A5F]" : "bg-[#1C1917]"
                      }`}
                    />
                  )}
                  <span>{getStatusLabel(activityState)}</span>
                  <span aria-hidden="true" className="text-[#A8A29E]">
                    ·
                  </span>
                  <span className="text-[#57534E]">
                    Voice: {activeVoiceOption.displayName}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#57534E] tabular-nums">
                  <span>{activeLanguageOption.englishName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDuration(durationSeconds)}</span>
                </div>
              </div>

              {/* Real-Time Acoustic Visualizer */}
              <AcousticWaveform
                activityState={activityState}
                inputLevelRef={inputLevelRef}
                outputLevelRef={outputLevelRef}
              />

              <p className="font-serif italic text-lg text-[#44403C] text-center px-2">
                &ldquo;{activeLanguageOption.greetingLine}&rdquo;
              </p>

              {/* Primary Audio Controls + Male Voice Selector */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePrimarySessionToggle}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isSessionActive
                        ? "bg-[#1C1917] text-[#FAF7F0] hover:bg-[#292524]"
                        : "bg-[#1E3A5F] text-white hover:bg-[#162C49]"
                    }`}
                  >
                    {isSessionActive ? (
                      <>
                        <PhoneOff className="w-4 h-4" aria-hidden="true" />
                        <span>End Voice Session</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" aria-hidden="true" />
                        <span>Start Voice Session</span>
                      </>
                    )}
                  </button>

                  {isSessionActive && (
                    <button
                      type="button"
                      onClick={toggleMute}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        isMuted
                          ? "bg-white border-[#1C1917] text-[#1C1917]"
                          : "bg-white border-[#E5DFD3] text-[#57534E] hover:text-[#1C1917]"
                      }`}
                    >
                      {isMuted ? (
                        <>
                          <MicOff className="w-4 h-4" aria-hidden="true" />
                          <span>Unmute</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" aria-hidden="true" />
                          <span>Mute Mic</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Male Voice Selector */}
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="voice-select"
                    className="text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0 flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Voice</span>
                  </label>
                  <select
                    id="voice-select"
                    value={voice}
                    onChange={(e) => changeVoice(e.target.value)}
                    disabled={voicesLoading}
                    className="bg-white border border-[#E5DFD3] rounded-lg px-3 py-2 text-xs font-medium text-[#1C1917] focus:border-[#1E3A5F] min-w-[140px]"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.displayName}
                        {v.accent ? ` (${v.accent})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeVoiceOption.description && (
                <p className="text-xs text-[#78716C]">
                  {activeVoiceOption.displayName}: {activeVoiceOption.description}.
                </p>
              )}
            </div>

            {/* Quick Localized Briefings */}
            <div>
              <p className="text-xs font-medium text-[#57534E] mb-2.5">
                Quick Briefings in {activeLanguageOption.englishName}
              </p>
              <div className="flex flex-wrap gap-2">
                {activeLanguageOption.quickPrompts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => sendTextPrompt(item.prompt)}
                    className="px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white hover:bg-[#F3EFE6] border border-[#E5DFD3] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Live Conversation Ledger */}
          <aside
            id="transcript"
            className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-xl flex flex-col h-[500px] lg:h-auto lg:min-h-[560px]"
          >
            <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#1C1917]">
                  Conversation Ledger
                </h2>
                <p className="text-xs text-[#78716C] tabular-nums">
                  {transcript.length}{" "}
                  {transcript.length === 1 ? "turn" : "turns"} recorded
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyTranscript}
                  disabled={transcript.length === 0}
                  aria-label="Copy transcript"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1E3A5F]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={clearTranscript}
                  disabled={transcript.length === 0}
                  aria-label="Clear transcript"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Scrollable Messages */}
            <div
              ref={ledgerScrollRef}
              className="ledger-scroll flex-1 overflow-y-auto px-5 py-5 space-y-5"
            >
              {transcript.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
                  <p className="font-serif text-xl text-[#1C1917]">
                    No dialogue recorded yet
                  </p>
                  <p className="text-xs text-[#78716C] mt-2 max-w-xs leading-relaxed">
                    Start a voice session and speak in English, French, Spanish,
                    Portuguese, or Korean — or type a prompt below to hear Worry
                    respond.
                  </p>
                </div>
              ) : (
                transcript.map((entry) => (
                  <div
                    key={entry.id}
                    className={`pb-4 border-b border-[#F3EFE6] last:border-b-0 ${
                      entry.speaker === "assistant" ? "text-[#1C1917]" : "text-[#44403C]"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-[#78716C] mb-1.5">
                      <span
                        className={`font-medium ${
                          entry.speaker === "assistant"
                            ? "text-[#1E3A5F]"
                            : "text-[#1C1917]"
                        }`}
                      >
                        {entry.speaker === "assistant" ? "Worry" : "You"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{entry.timestamp}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase">{entry.language}</span>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {entry.text}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Keyboard Prompt Bar */}
            <form
              onSubmit={handleTextSubmit}
              className="p-3.5 border-t border-[#E5DFD3] bg-[#FAF7F0]/60 rounded-b-xl flex items-center gap-2"
            >
              <label htmlFor="text-prompt-input" className="sr-only">
                Send a text message to Worry
              </label>
              <input
                id="text-prompt-input"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`Type in ${activeLanguageOption.englishName} or any supported language…`}
                className="flex-1 bg-white border border-[#E5DFD3] rounded-lg px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1E3A5F]"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center px-3.5 py-2 bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-40 text-white rounded-lg transition-colors shrink-0"
              >
                <SendHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </aside>
        </section>

        {/* 5-Language Fluency Matrix */}
        <section id="languages" className="py-16 border-t border-[#E5DFD3]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs text-[#57534E] mb-2">
                Seamless Mid-Session Switching
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] tracking-tight text-balance">
                Five Languages, Native Register
              </h2>
            </div>
            <p className="text-sm text-[#57534E] max-w-md leading-relaxed">
              Switch languages mid-conversation or simply speak in your preferred
              tongue — Worry adapts its cadence and vocabulary instantaneously.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#E5DFD3] rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E5DFD3] overflow-hidden">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isActive = lang.code === language;
              return (
                <div
                  key={lang.code}
                  className={`p-5 flex flex-col justify-between gap-5 transition-colors ${
                    isActive ? "bg-[#F3EFE6]/70" : "bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#78716C] mb-2">
                      <span>{lang.englishName}</span>
                      <span className="uppercase">{lang.code}</span>
                    </div>
                    <h3 className="font-serif text-2xl font-medium text-[#1C1917]">
                      {lang.nativeName}
                    </h3>
                    <p className="text-xs text-[#78716C] mt-1">
                      {lang.localeHint}
                    </p>
                    <p className="text-xs text-[#57534E] mt-4 leading-relaxed italic">
                      &ldquo;{lang.greetingLine}&rdquo;
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLanguageGreet(lang.code)}
                    className={`w-full py-2 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-[#1E3A5F] border-[#1E3A5F] text-white hover:bg-[#162C49]"
                        : "bg-[#FAF7F0] border-[#E5DFD3] text-[#1C1917] hover:bg-[#F3EFE6]"
                    }`}
                  >
                    Speak in {lang.englishName}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Executive Dossier — Raphaël Lacroix */}
        <ExecutiveDossier onAskWorry={handleDossierPrompt} />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5DFD3] py-8 mt-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78716C]">
          <p>
            Worry · Multilingual Executive Voice Assistant · Briefed on{" "}
            {CANDIDATE_PROFILE.fullName}
          </p>
          <div className="flex items-center gap-6">
            <a href="#studio" className="hover:text-[#1C1917] transition-colors">
              Voice Studio
            </a>
            <a href="#dossier" className="hover:text-[#1C1917] transition-colors">
              Executive Dossier
            </a>
            <a
              href={CANDIDATE_PROFILE.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1C1917] transition-colors"
            >
              Download CV (PDF)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
