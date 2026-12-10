"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { executionLayers } from "../../lib/fxcenter/agents";

const STEP_MS = 380;

/** Encendido secuencial del grafo por capas de dependencia. Es una animación del análisis, no de una operación financiera. */
export function useAgentRun() {
  const layers = useMemo(() => executionLayers(), []);
  const [layer, setLayer] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function start() {
    timers.current.forEach(clearTimeout);
    setLayer(-1);
    timers.current = layers.map((_, i) => setTimeout(() => setLayer(i), 200 + i * STEP_MS));
  }
  function finish() {
    timers.current.forEach(clearTimeout);
    setLayer(layers.length - 1);
  }

  const active = useMemo(() => new Set(layers.slice(0, layer + 1).flat()), [layers, layer]);
  return { layers, layer, active, running: layer >= 0 && layer < layers.length - 1, done: layer === layers.length - 1, start, finish };
}
