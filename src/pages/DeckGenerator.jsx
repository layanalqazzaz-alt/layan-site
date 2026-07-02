import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { httpsCallable } from 'firebase/functions';
import {
  ArrowLeft, Sparkles, Loader2, Download, ChevronLeft, ChevronRight, FileText
} from 'lucide-react';
import { functions } from '../firebase';

const SOURCE_OPTIONS = [
  { id: 'notes', label: 'Sales Call Notes' },
  { id: 'crm', label: 'CRM Export' },
  { id: 'performance', label: 'Monthly Performance Data' },
  { id: 'summary', label: 'Internal Summary' },
];

export default function DeckGenerator() {
  const [sourceType, setSourceType] = useState('notes');
  const [rawInput, setRawInput] = useState('');
  const [deck, setDeck] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const slideRef = useRef(null);

  const generateDeck = async (e) => {
    e.preventDefault();
    if (!rawInput.trim()) return;
    setLoading(true);
    setError('');
    setDeck(null);
    try {
      const call = httpsCallable(functions, 'generateDeck');
      const result = await call({ sourceType, input: rawInput });
      setDeck(result.data);
      setActiveSlide(0);
    } catch (err) {
      console.error('Deck generation error:', err);
      setError(err.message || 'Failed to generate deck. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const exportPdf = async () => {
    if (!deck) return;
    setExporting(true);
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [960, 540] });
      const originalSlide = activeSlide;

      for (let i = 0; i < deck.slides.length; i++) {
        setActiveSlide(i);
        await new Promise((resolve) => setTimeout(resolve, 60));
        const canvas = await html2canvas(slideRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        if (i > 0) pdf.addPage([960, 540], 'landscape');
        pdf.addImage(imgData, 'PNG', 0, 0, 960, 540);
      }

      setActiveSlide(originalSlide);
      pdf.save(`${(deck.title || 'deck').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      setError('Failed to export PDF.');
    } finally {
      setExporting(false);
    }
  };

  const slide = deck?.slides?.[activeSlide];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-slate-400 hover:text-slate-900 transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 uppercase tracking-tight">Deck Generator</span>
            <span className="text-slate-400">/</span>
            <span className="text-slate-500 font-medium">Turn raw data into a client-ready deck</span>
          </div>
        </div>
        {deck && (
          <button
            onClick={exportPdf}
            disabled={exporting}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Export PDF
          </button>
        )}
      </header>

      <div className="p-8 max-w-6xl mx-auto space-y-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-2xl font-black mb-1">Generate a Presentation</h2>
          <p className="text-slate-500 font-medium mb-6">
            Paste sales call notes, a CRM export, performance data, or an internal summary. We'll apply narrative
            logic and design standards to turn it into a client-ready, editable deck — like Chronicle's API, built
            into your Playbook.
          </p>

          <form onSubmit={generateDeck} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SOURCE_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setSourceType(opt.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                    sourceType === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder="Paste your raw content here..."
              className="w-full bg-white border border-slate-200 rounded-2xl p-4 min-h-[180px] outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
            />

            {error && <div className="text-sm text-red-500 font-medium">{error}</div>}

            <button
              type="submit"
              disabled={loading || !rawInput.trim()}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-8 py-4 rounded-2xl font-bold transition-colors"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
              {loading ? 'Generating...' : 'Generate Deck'}
            </button>
          </form>
        </div>

        {deck && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black">{deck.title}</h3>
                {deck.subtitle && <p className="text-slate-500 font-medium">{deck.subtitle}</p>}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveSlide((i) => Math.max(0, i - 1))}
                  disabled={activeSlide === 0}
                  className="p-2 rounded-xl bg-white border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-xs font-mono text-slate-400">
                  {activeSlide + 1} / {deck.slides.length}
                </span>
                <button
                  onClick={() => setActiveSlide((i) => Math.min(deck.slides.length - 1, i + 1))}
                  disabled={activeSlide === deck.slides.length - 1}
                  className="p-2 rounded-xl bg-white border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div
              ref={slideRef}
              className="bg-slate-900 rounded-[2rem] p-16 text-white shadow-xl"
              style={{ width: 960, height: 540, margin: '0 auto' }}
            >
              <div className="h-full flex flex-col justify-center">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-6">
                  <FileText size={14} /> Slide {activeSlide + 1}
                </div>
                <h4 className="text-4xl font-black mb-8 leading-tight">{slide?.heading}</h4>
                <ul className="space-y-4">
                  {slide?.bullets?.map((b, i) => (
                    <li key={i} className="flex items-start gap-3 text-lg text-slate-200 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 mt-2.5 flex-shrink-0"></span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-2 justify-center flex-wrap">
              {deck.slides.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setActiveSlide(i)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-colors ${
                    i === activeSlide ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
