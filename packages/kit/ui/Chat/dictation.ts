"use client";

import { useEffect, useRef, useState } from "react";
import { useIsClient } from "../shared/useIsClient";

/**
 * Internal: Chat composer dictation on the browser's own speech recognition (no dependency). The
 * mic shows only where SpeechRecognition (or the webkit-prefixed one) exists; that is known after
 * mount, so the server render and first paint have no mic.
 */

interface SpeechResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechEvent {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
}

interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function reducedMotion() {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * `supported` once mounted where the browser can dictate. `start` records and hands each final
 * phrase to `onText`; `stop` ends it. `stream` is the mic stream for the live level, opened only
 * when motion is allowed (the level is motion).
 */
export function useDictation(
  enabled: boolean,
  { onText, onStart, onStop }: { onText: (text: string) => void; onStart: () => void; onStop: () => void },
) {
  const isClient = useIsClient();
  const supported = enabled && isClient && recognitionCtor() !== null;
  const [recording, setRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handlers = useRef({ onText, onStart, onStop });
  useEffect(() => {
    handlers.current = { onText, onStart, onStop };
  });

  function release() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
  }

  function stop() {
    const current = recognition.current;
    if (!current) return;
    recognition.current = null;
    current.onend = null;
    current.stop();
    release();
    setRecording(false);
    handlers.current.onStop();
  }

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor || recognition.current) return;
    const next = new Ctor();
    next.continuous = true;
    next.interimResults = false;
    next.lang = document.documentElement.lang || navigator.language;
    next.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0].transcript.trim();
        if (result.isFinal && text) handlers.current.onText(text);
      }
    };
    next.onend = () => stop();
    next.onerror = () => stop();
    recognition.current = next;
    next.start();
    setRecording(true);
    handlers.current.onStart();
    if (!reducedMotion() && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((media) => {
          if (recognition.current !== next) {
            media.getTracks().forEach((track) => track.stop());
            return;
          }
          streamRef.current = media;
          setStream(media);
        })
        .catch(() => {});
    }
  }

  useEffect(
    () => () => {
      const current = recognition.current;
      recognition.current = null;
      if (current) {
        current.onend = null;
        current.abort();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  return { supported, recording, stream, start, stop };
}

/** 0 to 100 from the mic's loudness, read every frame while `stream` is open. */
export function useLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!stream || typeof AudioContext === "undefined") return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    context.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let frame = 0;
    let last = -1;
    const read = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const sample of data) sum += ((sample - 128) / 128) ** 2;
      // Speech sits low on this scale; step by 4 so quiet noise doesn't re-render every frame.
      const next = Math.min(100, Math.round((Math.sqrt(sum / data.length) * 400) / 4) * 4);
      if (next !== last) {
        last = next;
        setLevel(next);
      }
      frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(frame);
      void context.close();
      setLevel(0);
    };
  }, [stream]);
  return level;
}
