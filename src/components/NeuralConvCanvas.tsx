import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ModelPrediction } from '../engine/inference';

interface NeuralConvCanvasProps {
  prediction: ModelPrediction;
}

const COLS = 20;
const ROWS = 10;
const TOTAL_SLOTS = COLS * ROWS; // 200-token receptive field

/**
 * Three.js r188 3D Convolutional Receptive-Field Lattice (`threejs-fundamentals` + `threeui`).
 * Visualizes the live email's 200-token input matrix in 3D space:
 * - 200 instanced pillars represent token slots X in Z^(1x200), height & color driven by live token saliency.
 * - Three translucent sliding convolutional filter windows (k = 3, 4, 5) sweep across the active sequence.
 * - Uses THREE.Timer connected to document, capped DPR <= 2, IntersectionObserver pause, ResizeObserver,
 *   pointer-damped parallax orbit, prefers-reduced-motion static render, and full WebGL resource disposal.
 */
export const NeuralConvCanvas: React.FC<NeuralConvCanvasProps> = ({ prediction }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const predictionRef = useRef<ModelPrediction>(prediction);
  predictionRef.current = prediction;
  const needsStaticRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (needsStaticRenderRef.current) {
      needsStaticRenderRef.current();
    }
  }, [prediction]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 8.6, 12.6);
    camera.lookAt(0, -0.2, 0);

    const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(6, 11, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle base grid plane framing the 20x10 matrix
    const spacingX = 0.46;
    const spacingZ = 0.56;
    const gridW = COLS * spacingX + 0.5;
    const gridD = ROWS * spacingZ + 0.5;

    const plateGeo = new THREE.PlaneGeometry(gridW, gridD);
    plateGeo.rotateX(-Math.PI / 2);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x070b12,
      roughness: 0.85,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
    });
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.y = -0.04;
    rootGroup.add(plateMesh);

    const borderEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(gridW, 0.04, gridD));
    const borderMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    const borderLines = new THREE.LineSegments(borderEdges, borderMat);
    borderLines.position.y = -0.02;
    rootGroup.add(borderLines);

    // 200-token InstancedMesh pillars
    const pillarGeo = new THREE.BoxGeometry(0.32, 1, 0.34);
    pillarGeo.translate(0, 0.5, 0); // anchor base at y = 0
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.22,
    });
    const instancedPillars = new THREE.InstancedMesh(pillarGeo, pillarMat, TOTAL_SLOTS);
    instancedPillars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rootGroup.add(instancedPillars);

    // Initialize instanceColor buffer
    const tmpColor = new THREE.Color();
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      instancedPillars.setColorAt(i, tmpColor.setHex(0x1e293b));
    }

    // Three sliding Conv1D receptive field scanner frames (k = 3, 4, 5)
    const createKernelScanner = (k: number, hex: number) => {
      const w = k * spacingX + 0.08;
      const box = new THREE.BoxGeometry(w, 1.55, 0.48);
      const edges = new THREE.EdgesGeometry(box);
      const lineMat = new THREE.LineBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.85,
      });
      const fillMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      });
      const group = new THREE.Group();
      const wire = new THREE.LineSegments(edges, lineMat);
      const volume = new THREE.Mesh(box, fillMat);
      group.add(volume);
      group.add(wire);
      return { group, box, edges, lineMat, fillMat, k };
    };

    const scanners = [
      createKernelScanner(3, 0x38bdf8), // k=3 cyan
      createKernelScanner(4, 0x34d399), // k=4 emerald
      createKernelScanner(5, 0xfb7185), // k=5 coral-rose
    ];
    scanners.forEach((s) => rootGroup.add(s.group));

    // Smooth state buffers for the 200 heights
    const currentHeights = new Float32Array(TOTAL_SLOTS).fill(0.08);
    const dummy = new THREE.Object3D();

    const colorPad = new THREE.Color(0x111827);
    const colorNeutral = new THREE.Color(0x334e68);
    const colorPhish = new THREE.Color(0xfb7185);
    const colorLegit = new THREE.Color(0x34d399);
    const colorCue = new THREE.Color(0xfbbf24);

    const slotPosition = (idx: number) => {
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const x = (col - (COLS - 1) / 2) * spacingX;
      const z = (row - (ROWS - 1) / 2) * spacingZ;
      return { x, z, col, row };
    };

    // Pointer-damped parallax target (`add-mouse-driven-orbit`)
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = true;

    // Three.js r188 Timer (replaces deprecated THREE.Clock)
    const timer = new THREE.Timer();
    timer.connect(document);

    const updateScene = (elapsed: number, dt: number, instant: boolean) => {
      const pred = predictionRef.current;
      const activeLen = Math.max(3, Math.min(TOTAL_SLOTS, pred.tokens.length));
      const lerpFactor = instant ? 1 : Math.min(1, dt * 8.5);

      for (let i = 0; i < TOTAL_SLOTS; i++) {
        const { x, z } = slotPosition(i);
        const tok = i < pred.tokens.length ? pred.tokens[i] : null;

        let targetH = 0.06;
        if (tok) {
          const mag = Math.min(1.4, Math.abs(tok.totalScore) * 2.3);
          const wave = instant ? 0 : Math.sin(elapsed * 2.2 + i * 0.25) * 0.035;
          targetH = 0.24 + mag * 1.18 + wave;
        }

        currentHeights[i] += (targetH - currentHeights[i]) * lerpFactor;

        dummy.position.set(x, 0, z);
        dummy.scale.set(1, Math.max(0.05, currentHeights[i]), 1);
        dummy.updateMatrix();
        instancedPillars.setMatrixAt(i, dummy.matrix);

        if (!tok) {
          tmpColor.copy(colorPad);
        } else if (tok.isCue) {
          tmpColor.copy(colorCue);
        } else if (tok.totalScore > 0.08) {
          const t = Math.min(1, 0.35 + tok.totalScore * 1.4);
          tmpColor.copy(colorNeutral).lerp(colorPhish, t);
        } else if (tok.totalScore < -0.08) {
          const t = Math.min(1, 0.35 + Math.abs(tok.totalScore) * 1.4);
          tmpColor.copy(colorNeutral).lerp(colorLegit, t);
        } else {
          tmpColor.copy(colorNeutral);
        }
        instancedPillars.setColorAt(i, tmpColor);
      }

      instancedPillars.instanceMatrix.needsUpdate = true;
      if (instancedPillars.instanceColor) {
        instancedPillars.instanceColor.needsUpdate = true;
      }

      // Position the 3 convolutional windows (k=3, 4, 5)
      scanners.forEach((sc, sIdx) => {
        const maxStart = Math.max(0, activeLen - sc.k);
        let startSlot = 0;

        if (instant) {
          // Anchor on top phishing or legit phrase in reduced-motion mode
          const topPhrase =
            pred.topPhishingPhrases.find((p) => p.kernelSize === sc.k) ||
            pred.topLegitPhrases.find((p) => p.kernelSize === sc.k);
          startSlot = topPhrase
            ? Math.min(maxStart, topPhrase.startIndex)
            : Math.min(maxStart, sIdx * 6);
        } else {
          const speed = 4.2 + sIdx * 1.35;
          const rawPos = Math.floor((elapsed * speed + sIdx * 17) % Math.max(1, maxStart + 1));
          // Keep window within a single 20-col row so box doesn't wrap row boundaries
          const col = rawPos % COLS;
          startSlot = col + sc.k > COLS ? rawPos - (col + sc.k - COLS) : rawPos;
          startSlot = Math.max(0, Math.min(TOTAL_SLOTS - sc.k, startSlot));
        }

        const first = slotPosition(startSlot);
        const last = slotPosition(Math.min(TOTAL_SLOTS - 1, startSlot + sc.k - 1));
        sc.group.position.set((first.x + last.x) * 0.5, 0.72, first.z);
      });

      // Subtle damped camera/group tilt
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * lerpFactor;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * lerpFactor;
      rootGroup.rotation.y = pointerCurrent.x * 0.16;
      rootGroup.rotation.x = pointerCurrent.y * 0.08;

      borderMat.color.setHex(pred.isPhishing ? 0xfb7185 : 0x34d399);
      renderer.render(scene, camera);
    };

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (reduceMotionQuery.matches) {
        updateScene(0, 0.016, true);
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(host);

    needsStaticRenderRef.current = () => {
      if (reduceMotionQuery.matches || !isVisible) {
        updateScene(0, 0.016, true);
      }
    };

    const animate = () => {
      timer.update();
      if (!isVisible) return;
      if (reduceMotionQuery.matches) return;
      const dt = Math.min(0.05, timer.getDelta());
      updateScene(timer.getElapsed(), dt, false);
    };

    if (reduceMotionQuery.matches) {
      updateScene(0, 0.016, true);
    } else {
      renderer.setAnimationLoop(animate);
    }

    const onMotionPrefChange = () => {
      if (reduceMotionQuery.matches) {
        renderer.setAnimationLoop(null);
        updateScene(0, 0.016, true);
      } else {
        renderer.setAnimationLoop(animate);
      }
    };
    reduceMotionQuery.addEventListener('change', onMotionPrefChange);

    return () => {
      needsStaticRenderRef.current = null;
      reduceMotionQuery.removeEventListener('change', onMotionPrefChange);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      renderer.setAnimationLoop(null);
      timer.dispose();

      // Explicit Three.js r188 resource disposal (`threejs-fundamentals` Cleanup section)
      plateGeo.dispose();
      plateMat.dispose();
      borderEdges.dispose();
      borderMat.dispose();
      pillarGeo.dispose();
      pillarMat.dispose();
      instancedPillars.dispose();
      scanners.forEach((s) => {
        s.box.dispose();
        s.edges.dispose();
        s.lineMat.dispose();
        s.fillMat.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeTokens = prediction.tokens.length;
  const pct = (prediction.probability * 100).toFixed(1);

  return (
    <div className="relative w-full h-[250px] sm:h-[280px] rounded-xl bg-[#06090F] border border-[var(--line-subtle)] overflow-hidden select-none">
      {/* 3D Canvas Mount */}
      <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />

      {/* Top HUD Telemetry Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#080C14]/85 border border-white/10 text-[var(--ink-secondary)] backdrop-blur-md">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              prediction.isPhishing ? 'bg-rose-400' : 'bg-emerald-400'
            }`}
          />
          <span>Receptive Lattice · 20×10 Tokens</span>
        </div>
        <div
          className={`px-2.5 py-1 rounded-md border backdrop-blur-md font-semibold tabular-nums ${
            prediction.isPhishing
              ? 'bg-rose-950/75 border-rose-400/35 text-rose-200'
              : 'bg-emerald-950/75 border-emerald-400/35 text-emerald-200'
          }`}
        >
          P(spam) {pct}%
        </div>
      </div>

      {/* Bottom Kernel Legend Bar */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#080C14]/85 border border-white/[0.08] backdrop-blur-md text-[10px] font-mono text-[var(--ink-tertiary)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-sky-300">
            <span className="w-2 h-2 rounded-xs border border-sky-400 bg-sky-400/25" />
            k=3
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <span className="w-2 h-2 rounded-xs border border-emerald-400 bg-emerald-400/25" />
            k=4
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <span className="w-2 h-2 rounded-xs border border-rose-400 bg-rose-400/25" />
            k=5
          </span>
        </div>
        <span className="tabular-nums text-[var(--ink-secondary)]">
          Active: {activeTokens}/200 · pad: {prediction.padCount}
        </span>
      </div>
    </div>
  );
};
