import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { Printer } from 'lucide-react';

interface BarcodeLabelPrintButtonProps {
  value: string | null;
  productName: string;
  variantName: string;
}

export function BarcodeLabelPrintButton({ value, productName, variantName }: BarcodeLabelPrintButtonProps) {
  const [open, setOpen] = useState(false);
  const [copies, setCopies] = useState('1');
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open || !value || !svgRef.current) return;
    try {
      JsBarcode(svgRef.current, value, { format: 'CODE128', displayValue: true, fontSize: 13, height: 54, margin: 5, width: 1.7 });
    } catch {
      svgRef.current.innerHTML = '';
    }
  }, [open, value]);

  const print = () => {
    const count = Math.min(100, Math.max(1, Math.floor(Number(copies) || 1)));
    if (!value || !svgRef.current) return;
    const popup = window.open('', '_blank', 'width=600,height=700');
    if (!popup) return;
    const labels = Array.from({ length: count }, () => `<article class="label"><strong>${escapeHtml(productName)}</strong><span>${escapeHtml(variantName)}</span>${svgRef.current!.outerHTML}</article>`).join('');
    popup.document.write(`<!doctype html><html><head><title>Barcode labels</title><style>@page{size:auto;margin:8mm}body{font-family:Arial,sans-serif;margin:0}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8mm}.label{border:1px dashed #bbb;padding:5mm;text-align:center;break-inside:avoid}.label strong,.label span{display:block;font-size:11px;margin-bottom:3px}.label svg{max-width:100%;height:auto}@media print{.label{border:0}}</style></head><body><main class="grid">${labels}</main><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close()}</script></body></html>`);
    popup.document.close();
  };

  if (!value) return <span className="text-[11px] text-slate-400">Add barcode first</span>;
  return <><button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"><Printer className="h-3 w-3"/>Print label</button>{open && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Print barcode labels"><div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Print barcode labels</h3><button type="button" onClick={() => setOpen(false)} className="text-sm text-slate-500">Close</button></div><div className="rounded-lg border border-slate-200 p-3 text-center"><strong className="block text-xs">{productName}</strong><span className="block text-[11px] text-slate-500">{variantName}</span><svg ref={svgRef} className="mx-auto mt-2 max-w-full"/></div><label htmlFor="barcode-label-copies" className="mt-4 block text-xs font-medium">Number of copies</label><input id="barcode-label-copies" type="number" min="1" max="100" value={copies} onChange={e => setCopies(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/><button type="button" onClick={print} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white"><Printer className="h-4 w-4"/>Print labels</button></div></div>}</>;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}
