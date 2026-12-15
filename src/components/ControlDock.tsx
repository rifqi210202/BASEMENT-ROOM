import {
  Camera,
  ChevronDown,
  ChevronUp,
  Layers,
  Lightbulb,
  Moon,
  Mountain,
  RotateCcw,
  Sun,
  Tag,
  Wrench,
} from 'lucide-react';
import { CAMERA_PRESETS } from '../scene/basementSpecs';
import { LayerVisibility, LightingPreset } from './BasementViewport';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeCameraId: string;
  onSelectCamera: (id: string) => void;
  onResetCamera: () => void;
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  lightingMode: LightingPreset;
  onChangeLighting: (mode: LightingPreset) => void;
}

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  activeCameraId,
  onSelectCamera,
  onResetCamera,
  layers,
  onToggleLayer,
  lightingMode,
  onChangeLighting,
}: ControlDockProps) {
  const isDark = lightingMode === 'interior';

  const surfaceCls = isDark
    ? 'bg-[#171c24]/95 border-slate-700 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-800';

  const dividerCls = isDark ? 'bg-slate-700/80' : 'bg-slate-200';

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(980px,96vw)] pointer-events-none"
      data-testid="control-dock"
    >
      {/* Top-edge collapse / expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Tampilkan kontrol 3D' : 'Sembunyikan kontrol 3D'}
        className={`pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-medium shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${surfaceCls} hover:border-slate-400`}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tampilkan Kontrol</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sembunyikan Kontrol</span>
          </>
        )}
      </button>

      {/* Collapsible Unified Horizontal Control Dock (NO backdrop-filter over WebGL!) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border shadow-lg transition-all duration-200 ease-out overflow-hidden ${surfaceCls} ${
          collapsed
            ? 'max-h-0 opacity-0 translate-y-4 border-transparent pointer-events-none'
            : 'max-h-56 opacity-100 translate-y-0'
        }`}
      >
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          {/* Camera Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium pr-1 shrink-0 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sudut</span>
            </span>

            <div className="flex items-center gap-1" role="group" aria-label="Preset kamera">
              {CAMERA_PRESETS.map((preset) => {
                const active = preset.id === activeCameraId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectCamera(preset.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs'
                        : isDark
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onResetCamera}
                aria-label="Reset sudut kamera ke tampilan mockup"
                title="Reset kamera"
                className={`p-1.5 rounded-md transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                  isDark
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={`hidden lg:block w-px h-6 shrink-0 ${dividerCls}`} aria-hidden="true" />

          {/* Layer Visibility Toggles */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium pr-0.5 shrink-0 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Lapisan</span>
            </span>

            <LayerToggleButton
              label="Tanah"
              active={layers.terrain}
              isDark={isDark}
              icon={<Mountain className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => onToggleLayer('terrain')}
            />
            <LayerToggleButton
              label="MEP"
              active={layers.mep}
              isDark={isDark}
              icon={<Wrench className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => onToggleLayer('mep')}
            />
            <LayerToggleButton
              label="Lampu"
              active={layers.lighting}
              isDark={isDark}
              icon={<Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => onToggleLayer('lighting')}
            />
            <LayerToggleButton
              label="Anotasi"
              active={layers.annotations}
              isDark={isDark}
              icon={<Tag className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => onToggleLayer('annotations')}
            />
          </div>

          <div className={`hidden lg:block w-px h-6 shrink-0 ${dividerCls}`} aria-hidden="true" />

          {/* Lighting Environment Switch */}
          <div
            className={`inline-flex items-center p-0.5 rounded-lg border shrink-0 ${
              isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-slate-100 border-slate-200'
            }`}
            role="group"
            aria-label="Mode pencahayaan"
          >
            <button
              type="button"
              onClick={() => onChangeLighting('studio')}
              aria-pressed={lightingMode === 'studio'}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                lightingMode === 'studio'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLighting('interior')}
              aria-pressed={lightingMode === 'interior'}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                lightingMode === 'interior'
                  ? 'bg-slate-950 text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Interior</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LayerToggleButtonProps {
  label: string;
  active: boolean;
  isDark: boolean;
  icon: React.ReactNode;
  onClick: () => void;
}

function LayerToggleButton({ label, active, isDark, icon, onClick }: LayerToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        active
          ? isDark
            ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
            : 'bg-amber-50 border-amber-300 text-slate-900'
          : isDark
            ? 'bg-transparent border-slate-700 text-slate-400 hover:text-slate-200'
            : 'bg-transparent border-slate-200 text-slate-500 hover:text-slate-800'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
