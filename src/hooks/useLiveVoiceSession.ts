import { useCallback, useEffect, useRef, useState } from "react";
import type { SupportedLanguage } from "../data/dossier";
import {
  base64Pcm16ToAudioBuffer,
  computeRmsLevel,
  downsampleTo16kHz,
  float32ToBase64Pcm16,
} from "../utils/audio";
import type { VoiceActivityState } from "../components/AcousticWaveform";

export interface TranscriptEntry {
  id: string;
  speaker: "user" | "assistant";
  text: string;
  timestamp: string;
  language: SupportedLanguage;
  isStreaming?: boolean;
}

interface ServerMessage {
  type?: string;
  audio?: string;
  text?: string;
  message?: string;
  reason?: string;
  language?: SupportedLanguage;
  voice?: string;
}

function formatClockTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useLiveVoiceSession() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [voice, setVoice] = useState<string>("Charon");
  const [activityState, setActivityState] = useState<VoiceActivityState>("idle");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const inputLevelRef = useRef<number>(0);
  const outputLevelRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const languageRef = useRef<SupportedLanguage>("en");
  const pendingPromptRef = useRef<string | null>(null);
  const isReadyRef = useRef<boolean>(false);
  const analyserRafRef = useRef<number>(0);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const stopOutputPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    outputLevelRef.current = 0;
  }, []);

  const teardownAudioAndSocket = useCallback(() => {
    if (analyserRafRef.current) {
      window.cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = 0;
    }

    stopOutputPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    outputAnalyserRef.current = null;
    inputLevelRef.current = 0;
    outputLevelRef.current = 0;
    isReadyRef.current = false;

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }
  }, [stopOutputPlayback]);

  useEffect(() => {
    return () => {
      teardownAudioAndSocket();
    };
  }, [teardownAudioAndSocket]);

  useEffect(() => {
    const isConnected =
      activityState === "listening" ||
      activityState === "speaking" ||
      activityState === "muted";

    if (!isConnected) {
      return;
    }

    const timer = window.setInterval(() => {
      setDurationSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [activityState]);

  const appendStreamingTranscript = useCallback(
    (speaker: "user" | "assistant", chunk: string) => {
      if (!chunk) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.speaker === speaker && last.isStreaming) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: last.text + chunk,
          };
          return updated;
        }
        return [
          ...prev.map((entry) =>
            entry.isStreaming ? { ...entry, isStreaming: false } : entry
          ),
          {
            id: createId(),
            speaker,
            text: chunk,
            timestamp: formatClockTime(),
            language: languageRef.current,
            isStreaming: true,
          },
        ];
      });
    },
    []
  );

  const finalizeStreamingTurns = useCallback(() => {
    setTranscript((prev) =>
      prev.map((entry) =>
        entry.isStreaming ? { ...entry, isStreaming: false } : entry
      )
    );
  }, []);

  const scheduleOutputAudioChunk = useCallback(
    (base64Audio: string) => {
      const ctx = outputAudioCtxRef.current;
      const analyser = outputAnalyserRef.current;
      if (!ctx || !analyser) return;

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const audioBuffer = base64Pcm16ToAudioBuffer(ctx, base64Audio, 24000);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(analyser);

      const now = ctx.currentTime;
      if (nextStartTimeRef.current < now) {
        nextStartTimeRef.current = now + 0.02;
      }

      const startTime = nextStartTimeRef.current;
      nextStartTimeRef.current = startTime + audioBuffer.duration;
      activeSourcesRef.current.add(source);

      setActivityState("speaking");

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0 && isReadyRef.current) {
          outputLevelRef.current = 0;
          setActivityState(isMutedRef.current ? "muted" : "listening");
        }
      };

      source.start(startTime);
    },
    []
  );

  const startSession = useCallback(
    async (overrideOptions?: {
      language?: SupportedLanguage;
      voice?: string;
      initialPrompt?: string;
    }) => {
      const targetLanguage = overrideOptions?.language ?? language;
      const targetVoice = overrideOptions?.voice ?? voice;

      if (overrideOptions?.initialPrompt) {
        pendingPromptRef.current = overrideOptions.initialPrompt;
      }

      teardownAudioAndSocket();
      setErrorMessage(null);
      setIsMuted(false);
      isMutedRef.current = false;
      setDurationSeconds(0);
      setActivityState("connecting");

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Microphone capture is not supported in this browser context."
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        const inputAudioCtx = new AudioContext({ sampleRate: 16000 });
        const outputAudioCtx = new AudioContext({ sampleRate: 24000 });
        inputAudioCtxRef.current = inputAudioCtx;
        outputAudioCtxRef.current = outputAudioCtx;

        if (inputAudioCtx.state === "suspended") {
          await inputAudioCtx.resume();
        }
        if (outputAudioCtx.state === "suspended") {
          await outputAudioCtx.resume();
        }

        const analyser = outputAudioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.connect(outputAudioCtx.destination);
        outputAnalyserRef.current = analyser;
        nextStartTimeRef.current = outputAudioCtx.currentTime;

        const timeDomainData = new Float32Array(analyser.fftSize);
        const monitorOutputLevel = () => {
          if (outputAnalyserRef.current) {
            outputAnalyserRef.current.getFloatTimeDomainData(timeDomainData);
            outputLevelRef.current = computeRmsLevel(timeDomainData);
          }
          analyserRafRef.current = window.requestAnimationFrame(monitorOutputLevel);
        };
        analyserRafRef.current = window.requestAnimationFrame(monitorOutputLevel);

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/live?lang=${encodeURIComponent(
          targetLanguage
        )}&voice=${encodeURIComponent(targetVoice)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        const sourceNode = inputAudioCtx.createMediaStreamSource(stream);
        const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
        sourceNodeRef.current = sourceNode;
        processorRef.current = processor;

        // Connect through a silent gain node so ScriptProcessorNode ticks without mic loopback echo
        const silentGain = inputAudioCtx.createGain();
        silentGain.gain.value = 0;
        sourceNode.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputAudioCtx.destination);

        processor.onaudioprocess = (event) => {
          if (
            !wsRef.current ||
            wsRef.current.readyState !== WebSocket.OPEN ||
            !isReadyRef.current
          ) {
            return;
          }

          if (isMutedRef.current) {
            inputLevelRef.current = 0;
            return;
          }

          const rawInput = event.inputBuffer.getChannelData(0);
          const resampled = downsampleTo16kHz(rawInput, inputAudioCtx.sampleRate);
          inputLevelRef.current = computeRmsLevel(resampled);

          const base64Audio = float32ToBase64Pcm16(resampled);
          wsRef.current.send(
            JSON.stringify({
              type: "audio",
              audio: base64Audio,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as ServerMessage;

            if (msg.type === "ready") {
              isReadyRef.current = true;
              setActivityState(isMutedRef.current ? "muted" : "listening");

              if (pendingPromptRef.current) {
                const promptToSend = pendingPromptRef.current;
                pendingPromptRef.current = null;
                ws.send(JSON.stringify({ type: "text", text: promptToSend }));
                setTranscript((prev) => [
                  ...prev.map((entry) =>
                    entry.isStreaming ? { ...entry, isStreaming: false } : entry
                  ),
                  {
                    id: createId(),
                    speaker: "user",
                    text: promptToSend,
                    timestamp: formatClockTime(),
                    language: languageRef.current,
                    isStreaming: false,
                  },
                ]);
              }
            } else if (msg.type === "audio" && msg.audio) {
              scheduleOutputAudioChunk(msg.audio);
            } else if (msg.type === "inputTranscript" && msg.text) {
              appendStreamingTranscript("user", msg.text);
            } else if (msg.type === "outputTranscript" && msg.text) {
              appendStreamingTranscript("assistant", msg.text);
            } else if (msg.type === "interrupted") {
              stopOutputPlayback();
              finalizeStreamingTurns();
              if (isReadyRef.current) {
                setActivityState(isMutedRef.current ? "muted" : "listening");
              }
            } else if (msg.type === "turnComplete") {
              finalizeStreamingTurns();
            } else if (msg.type === "error") {
              setErrorMessage(
                msg.message || "Voice session encountered an error."
              );
              teardownAudioAndSocket();
              setActivityState("error");
            } else if (msg.type === "closed") {
              finalizeStreamingTurns();
              teardownAudioAndSocket();
              setActivityState("idle");
            }
          } catch {
            // Ignore malformed JSON frames
          }
        };

        ws.onerror = () => {
          setErrorMessage("WebSocket connection to the voice server failed.");
          teardownAudioAndSocket();
          setActivityState("error");
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            finalizeStreamingTurns();
            teardownAudioAndSocket();
            setActivityState((prev) => (prev === "error" ? "error" : "idle"));
          }
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.name === "NotAllowedError"
              ? "Microphone permission was denied. Please allow microphone access to start a live voice session."
              : err.message
            : "Unable to start microphone session.";
        setErrorMessage(message);
        teardownAudioAndSocket();
        setActivityState("error");
      }
    },
    [
      appendStreamingTranscript,
      finalizeStreamingTurns,
      language,
      scheduleOutputAudioChunk,
      stopOutputPlayback,
      teardownAudioAndSocket,
      voice,
    ]
  );

  const endSession = useCallback(() => {
    pendingPromptRef.current = null;
    finalizeStreamingTurns();
    teardownAudioAndSocket();
    setIsMuted(false);
    setActivityState("idle");
  }, [finalizeStreamingTurns, teardownAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      if (isReadyRef.current && activeSourcesRef.current.size === 0) {
        setActivityState(next ? "muted" : "listening");
      }
      return next;
    });
  }, []);

  const changeLanguage = useCallback((nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    languageRef.current = nextLang;

    if (
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN &&
      isReadyRef.current
    ) {
      wsRef.current.send(
        JSON.stringify({
          type: "setLanguage",
          language: nextLang,
        })
      );
    }
  }, []);

  const changeVoice = useCallback(
    (nextVoice: string) => {
      setVoice(nextVoice);
      const isActive =
        wsRef.current !== null &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING);
      if (isActive) {
        startSession({ language: languageRef.current, voice: nextVoice });
      }
    },
    [startSession]
  );

  const sendTextPrompt = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        isReadyRef.current
      ) {
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
        setTranscript((prev) => [
          ...prev.map((entry) =>
            entry.isStreaming ? { ...entry, isStreaming: false } : entry
          ),
          {
            id: createId(),
            speaker: "user",
            text: trimmed,
            timestamp: formatClockTime(),
            language: languageRef.current,
            isStreaming: false,
          },
        ]);
      } else {
        await startSession({
          language: languageRef.current,
          voice,
          initialPrompt: trimmed,
        });
      }
    },
    [startSession, voice]
  );

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  return {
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
    clearError: () => setErrorMessage(null),
  };
}
