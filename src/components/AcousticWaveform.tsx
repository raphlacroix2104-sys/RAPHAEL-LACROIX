import { useEffect, useRef, type MutableRefObject } from "react";

export type VoiceActivityState =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "muted"
  | "error";

interface AcousticWaveformProps {
  activityState: VoiceActivityState;
  inputLevelRef: MutableRefObject<number>;
  outputLevelRef: MutableRefObject<number>;
}

const BAR_COUNT = 44;

export function AcousticWaveform({
  activityState,
  inputLevelRef,
  outputLevelRef,
}: AcousticWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedBarsRef = useRef<Float32Array>(new Float32Array(BAR_COUNT));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationFrameId = 0;
    let phase = 0;

    const renderFrame = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (width > 0 && height > 0) {
        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);

        const inputLevel = inputLevelRef.current;
        const outputLevel = outputLevelRef.current;
        const activeEnergy =
          activityState === "speaking"
            ? Math.max(0.22, outputLevel)
            : activityState === "listening"
              ? Math.max(0.08, inputLevel)
              : activityState === "connecting"
                ? 0.14
                : 0.02;

        const isAssistantSpeaking = activityState === "speaking" || outputLevel > 0.05;
        const barColor = isAssistantSpeaking
          ? "#1E3A5F"
          : activityState === "listening"
            ? "#1C1917"
            : activityState === "error"
              ? "#991B1B"
              : "#A8A29E";

        const centerY = height / 2;
        const gap = width / BAR_COUNT;
        const barWidth = Math.max(2, Math.min(3.5, gap * 0.42));
        const maxBarHeight = height * 0.78;

        // Baseline hairline
        ctx.strokeStyle = "rgba(28, 25, 23, 0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        phase += prefersReducedMotion ? 0 : isAssistantSpeaking ? 0.09 : 0.045;

        const bars = smoothedBarsRef.current;
        for (let i = 0; i < BAR_COUNT; i++) {
          const normalizedPos = (i / (BAR_COUNT - 1)) * 2 - 1;
          const envelope = Math.exp(-normalizedPos * normalizedPos * 2.1);

          let targetAmp: number;
          if (activityState === "idle" || activityState === "muted") {
            targetAmp = 0.04 + 0.03 * envelope;
          } else if (prefersReducedMotion) {
            targetAmp = (0.15 + activeEnergy * 0.65) * envelope;
          } else {
            const waveA = Math.sin(phase + i * 0.34);
            const waveB = Math.cos(phase * 1.45 - i * 0.21);
            const harmonic = 0.5 + 0.5 * (waveA * 0.6 + waveB * 0.4);
            targetAmp = Math.min(1, (0.08 + activeEnergy * (0.45 + harmonic * 0.85)) * envelope);
          }

          bars[i] = bars[i] * 0.72 + targetAmp * 0.28;
          const barHeight = Math.max(3, bars[i] * maxBarHeight);
          const x = i * gap + (gap - barWidth) / 2;
          const y = centerY - barHeight / 2;

          ctx.fillStyle = barColor;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [activityState, inputLevelRef, outputLevelRef]);

  return (
    <div className="relative w-full h-24 sm:h-28 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        aria-label="Live acoustic waveform visualizer"
        className="w-full h-full block"
      />
    </div>
  );
}
