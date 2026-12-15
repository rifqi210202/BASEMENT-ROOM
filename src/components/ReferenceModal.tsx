import { useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';

interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
  hasExportBanner?: boolean;
}

const REFERENCE_IMAGE_PATH = '/assets/aistudio/1797329662160_558c362e.jpg';

export function ReferenceModal({ open, onClose, hasExportBanner = false }: ReferenceModalProps) {
  const [expanded, setExpanded] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!open) return null;

  return (
    <aside
      aria-label="Perbandingan referensi mockup"
      data-testid="reference-panel"
      className={`fixed z-30 right-3 sm:right-5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden transition-all duration-200 ${
        hasExportBanner ? 'top-24 sm:top-24' : 'top-18 sm:top-20'
      } ${expanded ? 'w-[min(740px,92vw)]' : 'w-[min(360px,88vw)]'}`}
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200 bg-slate-50">
        <div className="text-xs font-semibold text-slate-800 whitespace-nowrap">
          Referensi Mockup Asli
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Perkecil gambar referensi' : 'Perbesar gambar referensi'}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau referensi"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-2.5 bg-white">
        {imageError ? (
          <div className="aspect-video w-full rounded-lg bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-4 text-center">
            <span className="text-xs font-semibold text-slate-700">Gambar Mockup Basement B1</span>
            <span className="text-[11px] text-slate-500 mt-1">
              23,0 m × 29,1 m · Ramp Barat 15×5 m · Lift 2,7×2,9 m · Tangga 3,7×6,7 m
            </span>
          </div>
        ) : (
          <img
            src={REFERENCE_IMAGE_PATH}
            alt="Mockup 3D Cutaway Basement B1 23 m × 29,1 m"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-auto rounded-lg border border-slate-100 block"
          />
        )}
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 px-0.5">
          <span>Bandingkan langsung dengan model 3D</span>
          <span className="font-mono-tabular">23,0 m × 29,1 m</span>
        </div>
      </div>
    </aside>
  );
}
