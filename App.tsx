
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, MapPin, Loader2, Play, Pause, Save, History, RefreshCcw, Search, ChevronLeft, Volume2 } from 'lucide-react';
import { FieldObservation, GPSLocation } from './types';
import { analyzeGOU, generateSpeech } from './services/geminiService';
import AnalysisDisplay from './components/AnalysisDisplay';

const App: React.FC = () => {
  const [observation, setObservation] = useState<Partial<FieldObservation>>({
    images: [],
    notes: '',
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [history, setHistory] = useState<FieldObservation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [location, setLocation] = useState<GPSLocation | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Get location on mount
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
        (err) => console.error("Location error", err)
      );
    }
    
    // Load history from local storage
    const saved = localStorage.getItem('geosurveyor_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  // Explicitly typing file objects from FileList to avoid 'unknown' type errors
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setObservation(prev => ({
          ...prev,
          images: [...(prev.images || []), reader.result as string]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const startAnalysis = async () => {
    if (!observation.images?.length) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeGOU(
        observation.images, 
        observation.notes || '', 
        location
      );
      
      const newObs: FieldObservation = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        location,
        images: observation.images,
        notes: observation.notes || '',
        analysis: result
      };

      setObservation(newObs);
      const updatedHistory = [newObs, ...history];
      setHistory(updatedHistory);
      localStorage.setItem('geosurveyor_history', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error("Analysis failed", error);
      alert("Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Narrate analysis results using Web Audio API to handle raw PCM data
  const playNarration = async (lang: 'en' | 'ur') => {
    if (!observation.analysis) return;
    setIsSpeaking(true);
    try {
      const text = lang === 'en' 
        ? `Primary interpretation is ${observation.analysis.gou_summary.primary_interpretation} in a ${observation.analysis.gou_summary.setting} setting. Lithology: ${observation.analysis.host_rock_environment.lithology}.`
        : observation.analysis.urdu_summary;
      
      const audioData = await generateSpeech(text);
      
      // The API returns raw PCM data. Browsers cannot play this via standard <audio> elements or Blob URLs.
      // Use Web Audio API to decode and play the PCM stream.
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const dataInt16 = new Int16Array(audioData);
      const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => setIsSpeaking(false);
      source.start();
    } catch (error) {
      console.error("Audio error", error);
      setIsSpeaking(false);
    }
  };

  const reset = () => {
    setObservation({ images: [], notes: '' });
  };

  if (showHistory) {
    return (
      <div className="min-h-screen bg-stone-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={() => setShowHistory(false)}
            className="flex items-center gap-2 text-stone-500 hover:text-stone-900 mb-6 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" /> Back to Surveyor
          </button>
          <h1 className="text-3xl font-bold mb-8">Observation History</h1>
          <div className="grid gap-6">
            {history.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-stone-200">
                <History className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                <p className="text-stone-500">No observations recorded yet.</p>
              </div>
            ) : (
              history.map((obs) => (
                <div 
                  key={obs.id} 
                  className="bg-white p-4 rounded-xl shadow-sm border border-stone-200 flex gap-4 cursor-pointer hover:border-stone-400 transition-all"
                  onClick={() => {
                    setObservation(obs);
                    setShowHistory(false);
                  }}
                >
                  <img src={obs.images[0]} className="w-24 h-24 object-cover rounded-lg" alt="Field" />
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-lg">{obs.analysis?.gou_summary.primary_interpretation || "Unanalyzed"}</h3>
                      <span className="text-xs text-stone-400">{new Date(obs.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-stone-500 line-clamp-1">{obs.notes || "No notes provided"}</p>
                    <div className="mt-2 flex gap-2">
                       <span className="text-[10px] px-2 py-0.5 bg-stone-100 rounded-full text-stone-600">
                        {obs.analysis?.confidence.score || "0%"} Confidence
                       </span>
                       {obs.location && (
                         <span className="text-[10px] px-2 py-0.5 bg-blue-50 rounded-full text-blue-600 flex items-center gap-1">
                           <MapPin className="w-2 h-2" /> {obs.location.latitude.toFixed(4)}, {obs.location.longitude.toFixed(4)}
                         </span>
                       )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      {/* Header */}
      <header className="bg-stone-900 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 p-2 rounded-lg">
              <Search className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight">GeoSurveyor Kit</h1>
              <p className="text-[10px] uppercase tracking-widest opacity-60">Muhammad Yasin Khan, Analytical Head</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowHistory(true)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="History"
            >
              <History className="w-5 h-5" />
            </button>
            <button 
              onClick={reset}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="New Observation"
            >
              <RefreshCcw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-8">
        {!observation.analysis ? (
          <div className="space-y-8">
            {/* Input Section */}
            <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
              <div className="p-6 md:p-10 text-center">
                <div 
                  className="border-2 border-dashed border-stone-200 rounded-2xl p-12 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer group mb-6"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    multiple 
                    accept="image/*" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload}
                  />
                  <div className="bg-emerald-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    <Camera className="w-8 h-8 text-emerald-600" />
                  </div>
                  <h2 className="text-xl font-bold text-stone-800">New Geological Observation</h2>
                  <p className="text-stone-500 mt-1 max-w-xs mx-auto">Upload field images, thin sections, or samples for survey-grade analysis.</p>
                </div>

                {observation.images && observation.images.length > 0 && (
                  <div className="grid grid-cols-4 md:grid-cols-6 gap-2 mb-6">
                    {observation.images.map((img, i) => (
                      <div key={i} className="relative aspect-square">
                        <img src={img} className="w-full h-full object-cover rounded-lg border border-stone-200" alt="Observation" />
                        <button 
                          className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-0.5"
                          onClick={() => setObservation(prev => ({ ...prev, images: prev.images?.filter((_, idx) => idx !== i) }))}
                        >
                          <Play className="w-3 h-3 rotate-45" />
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg hover:bg-stone-50"
                    >
                      <Upload className="w-5 h-5 text-stone-400" />
                    </button>
                  </div>
                )}

                <div className="text-left space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-stone-600 mb-1">Field Notes & Metadata</label>
                    <textarea 
                      className="w-full p-4 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all h-32 text-sm"
                      placeholder="Enter site context, structural measurements, or chemical/spectral details..."
                      value={observation.notes}
                      onChange={(e) => setObservation(prev => ({ ...prev, notes: e.target.value }))}
                    ></textarea>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 bg-blue-50 text-blue-700 rounded-xl text-xs border border-blue-100">
                    <MapPin className="w-4 h-4" />
                    <span>
                      {location 
                        ? `GPS Captured: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)} (±${location.accuracy?.toFixed(0)}m)`
                        : "Detecting location..."}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={startAnalysis}
                  disabled={isAnalyzing || !observation.images?.length}
                  className="w-full mt-8 py-4 bg-stone-900 text-white rounded-xl font-bold text-lg hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-400 transition-all flex items-center justify-center gap-2 shadow-xl shadow-stone-200"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Synthesizing Data...
                    </>
                  ) : (
                    "Initialize GOU Analysis"
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-stone-200">
              <div className="flex gap-2">
                <button 
                  onClick={() => playNarration('en')}
                  disabled={isSpeaking}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Volume2 className="w-4 h-4" /> English Narration
                </button>
                <button 
                  onClick={() => playNarration('ur')}
                  disabled={isSpeaking}
                  className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-50 font-urdu"
                >
                  اردو خلاصہ
                </button>
              </div>
              <button 
                onClick={reset}
                className="px-4 py-2 text-stone-500 hover:text-stone-900 text-sm font-medium flex items-center gap-2"
              >
                <RefreshCcw className="w-4 h-4" /> New GOU
              </button>
            </div>
            
            <div className="bg-white p-2 rounded-xl border border-stone-200 mb-6">
               <div className="flex gap-2 overflow-x-auto p-2 pb-4">
                  {observation.images?.map((img, i) => (
                    <img key={i} src={img} className="h-32 rounded-lg object-cover flex-shrink-0" alt="Reference" />
                  ))}
               </div>
            </div>

            <AnalysisDisplay analysis={observation.analysis} />
          </div>
        )}
      </main>

      {/* Floating Action Button for Mobile */}
      {!observation.analysis && observation.images?.length && observation.images.length > 0 && !isAnalyzing && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-xs px-4 md:hidden">
          <button 
            onClick={startAnalysis}
            className="w-full py-4 bg-stone-900 text-white rounded-full font-bold shadow-2xl flex items-center justify-center gap-2"
          >
            Analyze Now
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
