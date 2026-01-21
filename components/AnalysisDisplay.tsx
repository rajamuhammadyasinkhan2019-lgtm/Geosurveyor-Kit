
import React from 'react';
import { GOUAnalysis } from '../types';
import { ShieldCheck, Map, Activity, Zap, Info, FileText, ChevronRight, Gem, Pickaxe } from 'lucide-react';

interface AnalysisDisplayProps {
  analysis: GOUAnalysis;
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ analysis }) => {
  const confidenceColor = (score: string) => {
    const val = parseInt(score);
    if (val > 80) return 'text-emerald-600';
    if (val > 50) return 'text-amber-600';
    return 'text-rose-600';
  };

  const getPotentialBadgeColor = (potential?: string) => {
    switch (potential?.toLowerCase()) {
      case 'high': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'medium': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'low': return 'bg-stone-100 text-stone-800 border-stone-200';
      default: return 'bg-rose-50 text-rose-800 border-rose-100';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Summary Header */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="bg-stone-900 p-4 text-white flex justify-between items-center">
          <div>
            <h2 className="text-sm font-medium opacity-80 uppercase tracking-wider">Primary Interpretation</h2>
            <p className="text-xl font-bold">{analysis.gou_summary.primary_interpretation}</p>
          </div>
          <div className="text-right">
            <span className={`text-3xl font-bold ${confidenceColor(analysis.confidence.score)}`}>
              {analysis.confidence.score}
            </span>
            <p className="text-xs opacity-70">Confidence Score</p>
          </div>
        </div>
        
        <div className="p-5 grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Map className="w-5 h-5 text-stone-500 mt-1 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-stone-500 uppercase">Geological Setting</p>
                <p className="font-medium">{analysis.gou_summary.setting}</p>
                <p className="text-sm text-stone-600">{analysis.gou_summary.location}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-stone-500 mt-1 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-stone-500 uppercase">Lithology</p>
                <p className="font-medium">{analysis.host_rock_environment.lithology}</p>
                <p className="text-sm text-stone-600">{analysis.host_rock_environment.tectonic_setting}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-stone-50 p-4 rounded-lg border border-stone-100">
            <p className="text-xs font-semibold text-stone-500 uppercase mb-2">Urdu Summary</p>
            <p className="font-urdu text-lg leading-relaxed text-right dir-rtl">{analysis.urdu_summary}</p>
          </div>
        </div>
      </div>

      {/* Economic Mineralogy Section */}
      {analysis.economic_mineralogy && analysis.economic_mineralogy.identified_minerals.length > 0 && (
        <div className="bg-white rounded-xl shadow-md border-l-4 border-l-amber-500 border border-stone-200 overflow-hidden">
          <div className="bg-amber-50 p-4 flex justify-between items-center border-b border-amber-100">
            <div className="flex items-center gap-2">
              <Gem className="w-6 h-6 text-amber-600" />
              <h3 className="font-bold text-amber-900">Economic Mineralogy (Gems & Ores)</h3>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getPotentialBadgeColor(analysis.economic_mineralogy.total_potential)}`}>
              Potential: {analysis.economic_mineralogy.total_potential}
            </span>
          </div>
          <div className="p-5 grid gap-4 md:grid-cols-2">
            {analysis.economic_mineralogy.identified_minerals.map((min, idx) => (
              <div key={idx} className="bg-stone-50 p-4 rounded-lg border border-stone-200">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-stone-900 flex items-center gap-2">
                    {min.category === 'Gemstone' ? <Gem className="w-4 h-4 text-emerald-500" /> : <Pickaxe className="w-4 h-4 text-amber-700" />}
                    {min.name}
                  </h4>
                  <span className="text-[10px] bg-stone-200 px-2 py-0.5 rounded text-stone-600 font-bold uppercase">{min.category}</span>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="text-stone-700 italic">"{min.economic_significance}"</p>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-stone-500 uppercase">Style</span>
                    <span className="text-stone-800">{min.mineralization_style}</span>
                  </div>
                  {min.associated_alteration.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-stone-500 uppercase">Alteration Patterns</span>
                      <div className="flex flex-wrap gap-1">
                        {min.associated_alteration.map((alt, i) => (
                          <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] border border-indigo-100">{alt}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Details Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Structural Analysis */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-stone-800">Structural Analysis</h3>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-stone-100 pb-2">
              <dt className="text-stone-500">Type</dt>
              <dd className="font-medium text-stone-900">{analysis.structural_analysis.structure_type}</dd>
            </div>
            <div className="flex justify-between border-b border-stone-100 pb-2">
              <dt className="text-stone-500">Orientation</dt>
              <dd className="font-medium text-stone-900">{analysis.structural_analysis.orientation}</dd>
            </div>
            <div className="flex justify-between border-b border-stone-100 pb-2">
              <dt className="text-stone-500">Style</dt>
              <dd className="font-medium text-stone-900">{analysis.structural_analysis.deformation_style}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Mineralization Control</dt>
              <dd className="font-medium text-stone-900">{analysis.structural_analysis.control_on_mineralization}</dd>
            </div>
          </dl>
        </div>

        {/* Evidence */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-stone-200">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-stone-800">Evidence Indicators</h3>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-stone-500 uppercase mb-1">Spectral (VNIR/SWIR)</p>
              <div className="flex flex-wrap gap-2">
                {analysis.spectral_chemical_evidence.spectral_features.map((f, i) => (
                  <span key={i} className="px-2 py-1 bg-amber-50 text-amber-700 text-xs rounded-md border border-amber-100">{f}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-500 uppercase mb-1">Chemical Triggers</p>
              <div className="flex flex-wrap gap-2">
                {analysis.spectral_chemical_evidence.chemical_indicators.map((f, i) => (
                  <span key={i} className="px-2 py-1 bg-stone-100 text-stone-700 text-xs rounded-md border border-stone-200">{f}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap & Uncertainties */}
      <div className="grid md:grid-cols-3 gap-6">
         <div className="md:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-stone-200">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-5 h-5 text-indigo-500" />
              <h3 className="font-bold text-stone-800">Confidence Reasoning (Heatmap)</h3>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed italic">"{analysis.confidence.heatmap_description}"</p>
            {analysis.uncertainty.length > 0 && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-xs font-semibold text-rose-500 uppercase mb-2">Identified Uncertainties</p>
                <ul className="text-sm text-stone-600 space-y-1">
                  {analysis.uncertainty.map((u, i) => <li key={i} className="flex items-start gap-2"><span>•</span> {u}</li>)}
                </ul>
              </div>
            )}
         </div>

         <div className="bg-stone-900 text-white p-5 rounded-xl shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-emerald-400" />
              <h3 className="font-bold">Recommendations</h3>
            </div>
            <ul className="space-y-3">
              {analysis.field_recommendations.map((r, i) => (
                <li key={i} className="text-xs flex gap-2 group">
                  <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
         </div>
      </div>
      
      <div className="text-center text-xs text-stone-400 py-4 italic border-t border-stone-100">
        Analytical Head: {analysis.analyst} • GeoSurveyor Kit V1.0
      </div>
    </div>
  );
};

export default AnalysisDisplay;
