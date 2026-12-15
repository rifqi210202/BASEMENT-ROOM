import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Image as ImageIcon, Loader2 } from 'lucide-react';
import {
  BasementViewport,
  BasementViewportHandle,
  LayerVisibility,
  LightingPreset,
} from './components/BasementViewport';
import { ControlDock } from './components/ControlDock';
import { ReferenceModal } from './components/ReferenceModal';
import { BasementModelStats } from './scene/buildBasementModel';
import { exportGroupToGlb, formatFileSize } from './scene/exportGlb';

type ExportState =
  | { status: 'idle' }
  | { status: 'exporting' }
  | { status: 'done'; sizeLabel: string; meshCount: number; filename: string }
  | { status: 'error'; message: string };

export default function App() {
  const viewportHandleRef = useRef<BasementViewportHandle | null>(null);
  const [modelStats, setModelStats] = useState<BasementModelStats | null>(null);

  const [activeCameraId, setActiveCameraId] = useState<string>('mockup');
  const [cameraRequestNonce, setCameraRequestNonce] = useState<number>(0);

  const [layers, setLayers] = useState<LayerVisibility>({
    terrain: true,
    mep: true,
    lighting: true,
    props: true,
    annotations: false,
  });

  const [lightingMode, setLightingMode] = useState<LightingPreset>('studio');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showReference, setShowReference] = useState<boolean>(false);
  const [exportState, setExportState] = useState<ExportState>({ status: 'idle' });

  const handleModelReady = useCallback((stats: BasementModelStats, handle: BasementViewportHandle) => {
    viewportHandleRef.current = handle;
    setModelStats(stats);
  }, []);

  const handleSelectCamera = useCallback((id: string) => {
    setActiveCameraId(id);
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleResetCamera = useCallback(() => {
    setActiveCameraId('mockup');
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleExportGlb = useCallback(async () => {
    const root = viewportHandleRef.current?.getExportRoot();
    if (!root) return;

    setExportState({ status: 'exporting' });
    try {
      const filename = layers.terrain
        ? 'basement-b1-23x29m-full.glb'
        : 'basement-b1-23x29m-struktur.glb';
      const result = await exportGroupToGlb(root, filename, { onlyVisible: true });
      setExportState({
        status: 'done',
        sizeLabel: formatFileSize(result.byteLength),
        meshCount: result.meshCount,
        filename: result.filename,
      });
    } catch (err) {
      setExportState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Gagal mengekspor file GLB.',
      });
    }
  }, [layers.terrain]);

  // Keyboard shortcut 'H' to toggle Zen/Cinema mode (collapse bottom dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isDark = lightingMode === 'interior';

  return (
    <main
      className={`relative w-screen h-screen overflow-hidden select-none ${
        isDark ? 'bg-[#1b2029]' : 'bg-[#f2f4f8]'
      }`}
      data-export-status={exportState.status}
      data-camera={activeCameraId}
    >
      {/* Full-Viewport 3D Interactive Scene */}
      <BasementViewport
        activeCameraId={activeCameraId}
        cameraRequestNonce={cameraRequestNonce}
        layers={layers}
        lightingMode={lightingMode}
        onModelReady={handleModelReady}
      />

      {/* Minimal Top Bar Overlay — Unobtrusive corners leaving 100% center viewport open */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-start justify-between gap-2 sm:gap-4 px-3 py-3 sm:px-5 sm:py-4">
        {/* Top-Left: Clean Architectural Title & Unboxed Typographic Specs */}
        <div
          className={`pointer-events-auto rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 border shadow-xs min-w-0 ${
            isDark
              ? 'bg-[#171c24]/92 border-slate-700 text-slate-100'
              : 'bg-white/92 border-slate-200/90 text-slate-900'
          }`}
        >
          <h1 className="text-xs sm:text-base font-bold tracking-tight leading-snug whitespace-nowrap">
            Basement B1 3D
          </h1>
          <div
            className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-mono-tabular ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            <span>23,0 × 29,1 m</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">Y -4,00 m</span>
            <span aria-hidden="true" className="hidden md:inline">
              ·
            </span>
            <span className="hidden md:inline">Plafon 3,60 m</span>
            {modelStats && (
              <>
                <span aria-hidden="true" className="hidden lg:inline">
                  ·
                </span>
                <span className="hidden lg:inline">
                  {modelStats.meshCount} mesh · {modelStats.triangleCount.toLocaleString('id-ID')} tri
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right: Reference Comparison Toggle + Primary GLB Export Action */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowReference((v) => !v)}
              aria-pressed={showReference}
              aria-label="Tampilkan referensi mockup"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 sm:px-3 rounded-lg border text-xs font-medium shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                showReference
                  ? 'bg-amber-50 border-amber-400 text-slate-900'
                  : isDark
                    ? 'bg-[#171c24]/95 border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Referensi Mockup</span>
              <span className="sm:hidden">Mockup</span>
            </button>

            <button
              type="button"
              onClick={handleExportGlb}
              disabled={!modelStats || exportState.status === 'exporting'}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              {exportState.status === 'exporting' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Ekspor…</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unduh .GLB</span>
                </>
              )}
            </button>
          </div>

          {/* Quiet real feedback line after exporting GLB */}
          {exportState.status === 'done' && (
            <div
              role="status"
              data-testid="glb-export-result"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] sm:text-[11px] font-mono-tabular shadow-xs max-w-[90vw] truncate ${
                isDark
                  ? 'bg-[#171c24]/95 border-emerald-700/70 text-emerald-300'
                  : 'bg-white/95 border-emerald-200 text-emerald-800'
              }`}
            >
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {exportState.filename} ({exportState.sizeLabel})
              </span>
            </div>
          )}

          {exportState.status === 'error' && (
            <div
              role="alert"
              className="px-2.5 py-1 rounded-md border border-red-300 bg-red-50 text-red-800 text-[11px]"
            >
              {exportState.message}
            </div>
          )}
        </div>
      </header>

      {/* Optional Reference Mockup Comparison Drawer */}
      <ReferenceModal
        open={showReference}
        onClose={() => setShowReference(false)}
        hasExportBanner={exportState.status === 'done' || exportState.status === 'error'}
      />

      {/* Collapsible Unified Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
        activeCameraId={activeCameraId}
        onSelectCamera={handleSelectCamera}
        onResetCamera={handleResetCamera}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        lightingMode={lightingMode}
        onChangeLighting={setLightingMode}
      />
    </main>
  );
}
