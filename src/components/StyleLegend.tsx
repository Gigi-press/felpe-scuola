import { Info } from 'lucide-react';
import { STYLE_LEGEND } from '../constants';

/** Promemoria per i rappresentanti: lettera dello stile → sigla → colori. */
export default function StyleLegend() {
  return (
    <div className="pt-4 sm:pt-6">
      <div className="flex items-center gap-1.5 text-orange-400 text-xs font-bold uppercase tracking-wider mb-2">
        <Info className="w-4 h-4" /> Promemoria stili
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {STYLE_LEGEND.map(s => (
          <div key={s.letter} className="bg-blue-900/80 rounded-xl border border-blue-800 p-2.5 flex items-center gap-2.5">
            {/* Mini felpa: colore della felpa con la scritta nel suo colore */}
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-lg border border-blue-700 flex items-center justify-center shrink-0 font-black text-sm"
              style={{ backgroundColor: s.hoodieColor, color: s.textColor }}
            >
              {s.letter}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-white">
                {s.letter} <span className="text-blue-300 font-bold">=</span> {s.code}
              </div>
              <div className="text-[11px] text-blue-200 leading-tight">
                felpa <strong className="text-white">{s.hoodie}</strong>, scritta <strong className="text-white">{s.text}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
