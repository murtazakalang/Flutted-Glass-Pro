
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Scissors, 
  Layout, 
  Maximize2, 
  Settings2, 
  Info,
  ChevronRight,
  RotateCcw,
  GlassWater,
  Save,
  Check,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Sheet, CutPiece, Unit, PackingResult } from './types';
import { packPieces } from './lib/packer';
import { formatInches } from './lib/units';
import { MeasurementInput } from './components/MeasurementInput';
import { jsPDF } from 'jspdf';
import { toCanvas } from 'html-to-image';

const App: React.FC = () => {
  const [unit, setUnit] = useState<Unit>('inches');
  
  // Initial demo data
  const [sheets, setSheets] = useState<Sheet[]>([
    { id: 's1', name: 'Standard Sheet', width: 48, height: 96, count: 1 }
  ]);
  
  const [cuts, setCuts] = useState<CutPiece[]>([
    { id: 'c1', name: 'Upper Panel', width: 24, height: 30, count: 2 },
    { id: 'c2', name: 'Lower Panel', width: 20, height: 40, count: 1 }
  ]);

  const [projectName, setProjectName] = useState('Untitled Project');
  const [savedProjects, setSavedProjects] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [pdfLoading, setPdfLoading] = useState<number | null>(null);

  useEffect(() => {
    const loaded = localStorage.getItem('flutecut_projects');
    if (loaded) {
      setSavedProjects(Object.keys(JSON.parse(loaded)));
    }
  }, []);

  const handleSaveProject = () => {
    setIsSaving(true);
    const existingStr = localStorage.getItem('flutecut_projects');
    const existing = existingStr ? JSON.parse(existingStr) : {};
    existing[projectName] = { sheets, cuts, unit };
    localStorage.setItem('flutecut_projects', JSON.stringify(existing));
    setSavedProjects(Object.keys(existing));
    setTimeout(() => setIsSaving(false), 2000);
  };

  const handleLoadProject = (name: string) => {
    const existingStr = localStorage.getItem('flutecut_projects');
    if (existingStr) {
      const data = JSON.parse(existingStr)[name];
      if (data) {
        setSheets(data.sheets || []);
        setCuts(data.cuts || []);
        setUnit(data.unit || 'inches');
        setProjectName(name);
      }
    }
  };

  const handleDownloadPDF = async (index: number, sheetName: string) => {
    const element = document.getElementById(`sheet-result-${index}`);
    if (!element) return;
    setPdfLoading(index);

    const ignoreElements = element.querySelectorAll('[data-html2canvas-ignore="true"]');
    const showElements = element.querySelectorAll('[data-html2canvas-show="true"]');
      
    const originalIgnoreStyles = Array.from(ignoreElements).map(el => (el as HTMLElement).style.display);
    const originalShowStyles = Array.from(showElements).map(el => (el as HTMLElement).style.display);

    ignoreElements.forEach(el => ((el as HTMLElement).style.display = 'none'));
    showElements.forEach(el => ((el as HTMLElement).style.display = 'block'));

    try {
       const canvas = await toCanvas(element, { pixelRatio: 2 });
       const imgData = canvas.toDataURL('image/png');
       const pdf = new jsPDF('p', 'mm', 'a4');
       const pdfWidth = pdf.internal.pageSize.getWidth();
       const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
       
       pdf.addImage(imgData, 'PNG', 5, 10, pdfWidth - 10, pdfHeight * ((pdfWidth - 10) / pdfWidth));
       pdf.save(`FluteCut_${projectName.replace(/\s+/g, '_')}_${sheetName.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
       console.error('Error generating PDF:', error);
       alert(`Could not generate PDF: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
    } finally {
       ignoreElements.forEach((el, i) => ((el as HTMLElement).style.display = originalIgnoreStyles[i]));
       showElements.forEach((el, i) => ((el as HTMLElement).style.display = originalShowStyles[i]));
       setPdfLoading(null);
    }
  };

  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);

  // Packing Logic
  const results = useMemo(() => {
    return packPieces(sheets, cuts);
  }, [sheets, cuts]);

  const addSheet = () => {
    const newSheet: Sheet = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Sheet ${sheets.length + 1}`,
      width: unit === 'mm' ? 1000 : 48,
      height: unit === 'mm' ? 2000 : 96,
      count: 1
    };
    setSheets([...sheets, newSheet]);
  };

  const addCut = () => {
    const newCut: CutPiece = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Part ${cuts.length + 1}`,
      width: unit === 'mm' ? 300 : 12,
      height: unit === 'mm' ? 600 : 24,
      count: 1
    };
    setCuts([...cuts, newCut]);
  };

  const removeSheet = (id: string) => setSheets(sheets.filter(s => s.id !== id));
  const removeCut = (id: string) => setCuts(cuts.filter(c => c.id !== id));

  const updateSheet = (id: string, field: keyof Sheet, value: string | number) => {
    setSheets(sheets.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const updateCut = (id: string, field: keyof CutPiece, value: string | number) => {
    setCuts(cuts.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const formatVal = (val: number) => {
    if (unit === 'inches') return formatInches(val);
    return `${val} mm`;
  };

  // Helper to get original sheet definition from instance ID (e.g., s1-0 -> s1)
  const getBaseSheet = (instanceId: string) => {
    const idx = instanceId.lastIndexOf('-');
    const baseId = idx !== -1 ? instanceId.substring(0, idx) : instanceId;
    return sheets.find(s => s.id === baseId) || sheets.find(s => s.id === instanceId);
  };

  const totalUsedArea = results.reduce((acc, r) => acc + r.usedArea, 0);
  const totalUsedSheetArea = results.reduce((acc, r) => {
    const s = getBaseSheet(r.sheetId);
    return acc + (s ? s.width * s.height : 0);
  }, 0);
  const averageEfficiency = totalUsedSheetArea > 0 ? (totalUsedArea / totalUsedSheetArea) * 100 : 0;

  // Identify unplaced pieces
  const placedPieceIds = new Set(results.flatMap(r => r.placedPieces.map(p => p.piece.id)));
  const unplacedPieces = cuts.filter(c => {
    // Check if at least one instance of this cut part is missing
    // Since we give parts suffix in packer, we check by the original id prefix
    const placedCount = results.flatMap(r => r.placedPieces).filter(p => p.piece.id.startsWith(c.id)).length;
    return placedCount < c.count;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans p-6 text-slate-900 selection:bg-indigo-100">
      {/* Header Section */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl flex items-center gap-2 font-bold tracking-tight text-slate-800">
            <GlassWater size={28} className="text-indigo-600" />
            FluteCut Pro
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <input 
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-sm border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none bg-transparent font-medium text-slate-600 px-1 py-0.5 w-48 transition-colors"
              placeholder="Project Name..."
            />
            <button 
              onClick={handleSaveProject} 
              className="px-2 py-1 text-[10px] uppercase font-bold tracking-wider bg-slate-200 hover:bg-indigo-100 text-slate-600 rounded flex items-center gap-1 transition-colors"
            >
              {isSaving ? <Check size={12} className="text-emerald-600" /> : <Save size={12} />}
              {isSaving ? 'Saved' : 'Save'}
            </button>
            {savedProjects.length > 0 && (
              <select 
                className="px-2 py-1 text-[10px] uppercase font-bold tracking-wider bg-slate-200 hover:bg-slate-300 text-slate-600 rounded outline-none h-[24px]"
                onChange={(e) => {
                  if(e.target.value) handleLoadProject(e.target.value);
                  e.target.value = ""; 
                }}
              >
                <option value="">Load Project...</option>
                {savedProjects.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            )}
          </div>
        </div>
        <div className="flex bg-slate-200 p-1 rounded-lg shrink-0">
          <button 
            onClick={() => setUnit('inches')}
            className={`px-4 py-1.5 text-sm font-semibold rounded shadow-sm transition-all ${unit === 'inches' ? 'bg-white text-indigo-600' : 'text-slate-600 shadow-none'}`}
          >
            Inches (8-Soot)
          </button>
          <button 
            onClick={() => setUnit('mm')}
            className={`px-4 py-1.5 text-sm font-semibold rounded shadow-sm transition-all ${unit === 'mm' ? 'bg-white text-indigo-600' : 'text-slate-600 shadow-none'}`}
          >
            Millimeters (mm)
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-grow items-start">
        {/* Sidebar Navigation / Inputs Column */}
        <aside className="col-span-1 md:col-span-4 flex flex-col gap-6 w-full">
          {/* Available Sheets */}
          <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Master Sheet Dimensions</h2>
              <button 
                onClick={addSheet}
                className="text-indigo-600 text-xs font-bold hover:text-indigo-700 transition-colors"
              >
                + Add Sheet
              </button>
            </div>
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {sheets.map((sheet) => (
                  <motion.div 
                    key={sheet.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 hover:border-indigo-200 transition-all group relative"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <input 
                        className="bg-transparent font-medium text-sm focus:outline-none w-1/2 text-slate-700"
                        value={sheet.name}
                        onChange={(e) => updateSheet(sheet.id, 'name', e.target.value)}
                      />
                      <div className="flex items-center gap-1">
                        <div className="flex items-center gap-1 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-sm">
                          <span className="text-[10px] text-slate-400 font-bold">QTY</span>
                          <input 
                            type="number"
                            className="w-8 bg-transparent text-xs font-bold focus:outline-none text-center text-slate-700"
                            value={sheet.count || 1}
                            onChange={(e) => updateSheet(sheet.id, 'count', parseInt(e.target.value) || 1)}
                          />
                        </div>
                        <button onClick={() => removeSheet(sheet.id)} className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 hover:bg-slate-100 rounded transition-all">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <MeasurementInput 
                        label="Width (Across)"
                        value={sheet.width}
                        unit={unit}
                        onChange={(val) => updateSheet(sheet.id, 'width', val)}
                      />
                      <MeasurementInput 
                        label="Height (Vertical Ribs)"
                        value={sheet.height}
                        unit={unit}
                        onChange={(val) => updateSheet(sheet.id, 'height', val)}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>

          {/* Cutting List */}
          <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex-grow">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Required Cut Sizes</h2>
              <button 
                onClick={addCut}
                className="text-indigo-600 text-xs font-bold hover:text-indigo-700 transition-colors"
              >
                + Add Size
              </button>
            </div>
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {cuts.map((cut) => (
                  <motion.div 
                    key={cut.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl hover:border-indigo-300 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <input 
                        className="bg-transparent font-medium text-sm focus:outline-none w-2/3 text-slate-700"
                        value={cut.name}
                        onChange={(e) => updateCut(cut.id, 'name', e.target.value)}
                      />
                      <div className="flex items-center gap-1 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-sm">
                        <span className="text-[10px] text-slate-400 font-bold">QTY</span>
                        <input 
                          type="number"
                          className="w-8 bg-transparent text-xs font-bold focus:outline-none text-center text-slate-700"
                          value={cut.count}
                          onChange={(e) => updateCut(cut.id, 'count', parseInt(e.target.value) || 1)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <MeasurementInput 
                        label="Width (Across)"
                        value={cut.width}
                        unit={unit}
                        onChange={(val) => updateCut(cut.id, 'width', val)}
                      />
                      <MeasurementInput 
                        label="Height (Vertical Ribs)"
                        value={cut.height}
                        unit={unit}
                        onChange={(val) => updateCut(cut.id, 'height', val)}
                      />
                    </div>
                    <button onClick={() => removeCut(cut.id)} className="mt-3 opacity-0 group-hover:opacity-100 flex items-center justify-center w-full py-1 text-slate-400 hover:text-red-500 hover:bg-slate-100 border-t border-slate-200 rounded-bl rounded-br text-[10px] font-bold uppercase transition-all">
                      Remove
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </aside>

        {/* Main Analysis Area (Visualizer) */}
        <main className="col-span-1 md:col-span-8 flex flex-col gap-6">
          {/* Header Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard 
              label="Sheets Used" 
              value={`${results.length} / ${sheets.reduce((acc, s) => acc + (s.count || 1), 0)}`} 
            />
            <StatCard 
              label="Required Pieces" 
              value={cuts.reduce((a, b) => a + b.count, 0).toString()} 
            />
            <StatCard 
              label="Avg. Efficiency" 
              value={`${averageEfficiency.toFixed(1)}%`} 
              color={averageEfficiency > 80 ? 'text-emerald-500' : 'text-indigo-600'}
            />
            <StatCard 
              label="Total Waste" 
              value={`${(100 - (sheets.length > 0 ? averageEfficiency : 0)).toFixed(1)}%`} 
              color="text-red-500"
            />
          </div>

          {/* Results / Visualizers container */}
          <div className="space-y-6">
            {unplacedPieces.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-xl p-5 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-2 text-red-600">
                  <Info size={18} />
                  <h3 className="font-bold text-sm tracking-wide">Optimization Warning</h3>
                </div>
                <p className="text-xs text-red-500/90 mb-3">
                  The following pieces could not fit into any available sheets. Consider adding more or larger sheets.
                </p>
                <div className="flex flex-wrap gap-2">
                  {unplacedPieces.map(p => (
                    <div key={p.id} className="bg-white px-2 py-1 flex items-center rounded-md border border-red-200 text-xs font-semibold text-red-600 shadow-sm">
                      {p.name} ({p.width} x {p.height})
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {results.length === 0 && sheets.length > 0 && cuts.length > 0 && unplacedPieces.length === 0 && (
              <div className="bg-white rounded-xl p-12 text-center border-2 border-dashed border-slate-300 flex flex-col items-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-4">
                  <Layout size={28} />
                </div>
                <h3 className="text-md font-bold text-slate-700 mb-1">No pieces fit available sheets</h3>
                <p className="text-slate-500 text-sm max-w-sm">Adjust sheet dimensions or piece sizes to begin the nesting calculation.</p>
              </div>
            )}

            {results.map((result, idx) => {
              const sheet = getBaseSheet(result.sheetId);
              if (!sheet) return null;

              return (
                <div key={result.sheetId + idx} id={`sheet-result-${idx}`} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 relative overflow-hidden flex flex-col">
                  {/* Visualizer Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4" data-html2canvas-ignore="true">
                    <div>
                      <h2 className="text-sm font-bold text-slate-700">Visualization: {sheet.name}</h2>
                      <p className="text-xs text-slate-500">Master: {formatVal(sheet.width)} x {formatVal(sheet.height)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-indigo-100 border border-indigo-400"></div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Used ({result.efficiency.toFixed(1)}%)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-red-50 border border-red-200"></div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Scrap</span>
                      </div>
                      <div className="w-px h-5 bg-slate-200 mx-1 hidden sm:block"></div>
                      <button
                        onClick={() => handleDownloadPDF(idx, sheet.name)}
                        disabled={pdfLoading === idx}
                        className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-md font-bold transition-colors disabled:opacity-50"
                      >
                        <Download size={14} /> 
                        {pdfLoading === idx ? 'Generating...' : 'Save PDF'}
                      </button>
                    </div>
                  </div>

                  {/* Clean header for PDF only */}
                  <div className="hidden" data-html2canvas-show="true" style={{ display: 'none' }}>
                    <h2 className="text-xl font-bold mb-2">FluteCut Pro: {projectName}</h2>
                    <p className="text-sm font-bold mb-4">Sheet: {sheet.name} ({formatVal(sheet.width)} x {formatVal(sheet.height)})</p>
                  </div>

                  {/* The Sheet Canvas */}
                  <div className="w-full bg-slate-100 border-2 border-dashed border-slate-300 relative rounded-lg p-1.5 flex justify-center items-center py-6 min-h-[400px]">
                    {/* The Inner Box for proportion */}
                    <div 
                      className="relative border border-slate-300 bg-white overflow-hidden shadow-inner flex-shrink-0"
                      style={{
                        width: `min(100%, 650px)`,
                        aspectRatio: `${sheet.width} / ${sheet.height}`,
                        maxHeight: '650px'
                      }}
                    >
      {/* Fluted Lines Background for Scrap/Master */}
                      <div className="absolute inset-0 bg-slate-100/50" />
                      
                      {/* Placed Pieces */}
                      {result.placedPieces.map((p, pIdx) => (
                        <motion.div
                          key={p.piece.id}
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: pIdx * 0.05 }}
                          className="absolute bg-indigo-50 border-2 border-indigo-500 flex flex-col items-center justify-center overflow-hidden z-10"
                          style={{
                            left: `${(p.x / sheet.width) * 100}%`,
                            top: `${(p.y / sheet.height) * 100}%`,
                            width: `${(p.width / sheet.width) * 100}%`,
                            height: `${(p.height / sheet.height) * 100}%`
                          }}
                        >
                          <span className="relative z-20 text-[min(1.5vw,10px)] max-w-full font-bold text-indigo-800 text-center px-1 truncate drop-shadow-sm">
                            {formatVal(p.width)} x {formatVal(p.height)}
                          </span>
                          {/* Note: In small boxes we might not explicitly show the label name if it gets too tiny, but we add it for clarity */}
                          <span className="relative z-20 text-[min(1.2vw,8px)] max-w-full font-medium text-indigo-700/80 text-center px-1 truncate">
                            {p.piece.name}
                          </span>
                        </motion.div>
                      ))}

                      {/* Visualizing Free Rects (Scrap) for full clarity matching HTML structure conceptually */}
                      {result.remainingRects.map((rect, rIdx) => (
                         // only show somewhat identifiable scraps
                         (rect.width > 0 && rect.height > 0) && (
                           <div
                             key={`rect-${rIdx}`}
                             className="absolute bg-red-400/[0.03] flex items-center justify-center z-0"
                             style={{
                               left: `${(rect.x / sheet.width) * 100}%`,
                               top: `${(rect.y / sheet.height) * 100}%`,
                               width: `${(rect.width / sheet.width) * 100}%`,
                               height: `${(rect.height / sheet.height) * 100}%`
                             }}
                           />
                         )
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-4">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex-grow">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-3 flex items-center gap-1.5 tracking-wider">
                         <ChevronRight size={12} className="text-slate-300" /> Cut List Report
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {result.placedPieces.map((p, i) => (
                          <div key={i} className="flex flex-col bg-white border border-slate-200 px-3 py-2 rounded shadow-sm">
                            <span className="text-xs font-bold text-slate-700 truncate">{p.piece.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {formatVal(p.width)} × {formatVal(p.height)} @ ({formatVal(p.x)}, {formatVal(p.y)})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string;
  color?: string;
  icon?: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, color = 'text-slate-700' }) => (
  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 shadow-sm transition-all hover:bg-slate-100/50">
    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">{label}</p>
    <p className={`text-2xl font-bold tracking-tight ${color}`}>{value}</p>
  </div>
);

export default App;

