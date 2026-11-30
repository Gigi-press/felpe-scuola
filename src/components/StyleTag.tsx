import { styleInfo } from '../constants';

/** Piccolo promemoria accanto a un capo: [A] BR · felpa Bianca, scritta Rosa */
export default function StyleTag({ productId }: { productId: string }) {
  const s = styleInfo(productId);
  if (!s) return null;
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-4 h-4 rounded border border-slate-300 text-[9px] font-black"
        style={{ backgroundColor: s.hoodieColor, color: s.textColor }}
      >
        {s.letter}
      </span>
      <span className="text-slate-500">
        <strong className="text-slate-700">{s.code}</strong> · felpa {s.hoodie}, scritta {s.text}
      </span>
    </span>
  );
}
