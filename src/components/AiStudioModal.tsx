import React, { useState } from 'react';
import {
  Sparkles,
  Camera,
  Image as ImageIcon,
  Loader2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Ruler,
  Edit3,
} from 'lucide-react';
import { DesignImageAsset, FurnitureDesign, FurnitureType } from '../types/furniture';

interface AiStudioModalProps {
  isOpen: boolean;
  isOnline?: boolean;
  activeProjectId?: string;
  activeDesignId?: string;
  onSaveLocalImage?: (asset: DesignImageAsset) => void;
  onClose: () => void;
  onApplyAiDesign?: (extracted: Partial<FurnitureDesign>) => void;
}

export const AiStudioModal: React.FC<AiStudioModalProps> = ({
  isOpen,
  isOnline = true,
  activeProjectId = 'proj-1',
  activeDesignId = 'des-wardrobe-1',
  onSaveLocalImage,
  onClose,
  onApplyAiDesign,
}) => {
  const [activeTab, setActiveTab] = useState<'analyze' | 'generate'>('analyze');
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Editable dimensions state allowing user to tweak AI suggestions before applying
  const [editableType, setEditableType] = useState<FurnitureType>('wardrobe');
  const [editableName, setEditableName] = useState('AI Custom Unit');
  const [editableWidth, setEditableWidth] = useState(72);
  const [editableHeight, setEditableHeight] = useState(84);
  const [editableDepth, setEditableDepth] = useState(24);
  const [editableThickness, setEditableThickness] = useState<18 | 12>(18);

  // Generation state
  const [genPrompt, setGenPrompt] = useState(
    'Modern luxury king bed with upholstered fluted headboard, warm indirect LED lighting, integrated floating nightstands, and hydraulic underbed storage in a master bedroom'
  );
  const [generating, setGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setImageFile(event.target?.result as string);
      setAnalysisResult(null);
      setAnalysisError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAnalysis = async () => {
    if (!imageFile) return;
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const base64Data = imageFile.split(',')[1] || imageFile;
      const res = await fetch('/api/gemini/analyze-furniture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze furniture image');
      }
      setAnalysisResult(data);

      // Populate editable fields with AI suggestions
      if (data.furnitureType) setEditableType(data.furnitureType);
      if (data.suggestedName) setEditableName(data.suggestedName);
      if (data.estimatedDimensions?.widthInches) setEditableWidth(data.estimatedDimensions.widthInches);
      if (data.estimatedDimensions?.heightInches) setEditableHeight(data.estimatedDimensions.heightInches);
      if (data.estimatedDimensions?.depthInches) setEditableDepth(data.estimatedDimensions.depthInches);
      if (data.carcassBoardThickness === 12 || data.carcassBoardThickness === 18) {
        setEditableThickness(data.carcassBoardThickness);
      }
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || 'Error communicating with AI service');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunGeneration = async () => {
    if (!genPrompt.trim()) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/gemini/generate-design-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: genPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate concept image');
      }
      if (data.imageUrl) {
        setGeneratedImageUrl(data.imageUrl);
      } else {
        throw new Error('No image was returned by the model');
      }
    } catch (err: any) {
      console.error(err);
      setGenError(err.message || 'Error generating concept render');
    } finally {
      setGenerating(false);
    }
  };

  const applyExtractedSpecs = () => {
    if (!onApplyAiDesign) return;
    onApplyAiDesign({
      name: editableName || 'AI Verified Furniture Unit',
      type: editableType,
      widthInches: editableWidth,
      heightInches: editableHeight,
      depthInches: editableDepth,
      carcassBoardThickness: editableThickness,
      backBoardThickness: 12,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-800/90 px-5 py-3.5 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-100">
              Gemini AI Photo-to-Furniture Studio
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-sm font-semibold p-1"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('analyze')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 transition border-b-2 ${
              activeTab === 'analyze'
                ? 'border-sky-500 text-sky-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Photo to 3D Furniture Design</span>
          </button>
          <button
            onClick={() => setActiveTab('generate')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 transition border-b-2 ${
              activeTab === 'generate'
                ? 'border-sky-500 text-sky-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>AI 3D Concept Renders</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'analyze' ? (
            <div className="space-y-4">
              {/* Mandatory Accuracy Disclaimer */}
              <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-3 flex items-start gap-2.5 text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-amber-300">Carpentry Measurement Rule:</span>
                  <p className="text-[11px] leading-relaxed text-amber-200/90">
                    Never treat AI-estimated dimensions as exact fabrication measurements.
                    Always verify room walls with an actual physical measuring tape on site before cutting boards.
                  </p>
                </div>
              </div>

              {!isOnline && (
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3 text-slate-300 text-[11px]">
                  <strong className="text-amber-400">Offline Mode:</strong> You can attach photos and save them locally to your design offline. Gemini AI analysis requires an internet connection.
                </div>
              )}

              {/* Upload Box */}
              <div className="border-2 border-dashed border-slate-700 hover:border-sky-500/60 rounded-xl p-4 text-center bg-slate-950/40 transition">
                {imageFile ? (
                  <div className="space-y-3">
                    <img
                      src={imageFile}
                      alt="Uploaded room"
                      className="max-h-48 mx-auto rounded-lg border border-slate-700 object-contain"
                    />
                    <div className="flex flex-wrap justify-center gap-2">
                      <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700">
                        Choose Different Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                        />
                      </label>
                      {onSaveLocalImage && (
                        <button
                          type="button"
                          onClick={() => {
                            onSaveLocalImage({
                              id: 'img-' + Date.now(),
                              projectId: activeProjectId,
                              designId: activeDesignId,
                              name: editableName || 'Room Photo',
                              dataUrl: imageFile,
                              source: 'uploaded',
                              createdAt: new Date().toISOString(),
                            });
                          }}
                          className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-3 py-1.5 rounded-lg shadow"
                        >
                          Save Photo Locally
                        </button>
                      )}
                      <button
                        onClick={handleRunAnalysis}
                        disabled={analyzing || !isOnline}
                        className="bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1.5 shadow"
                      >
                        {analyzing ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Analyzing with Gemini...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            {isOnline ? 'Identify Furniture & Dimensions' : 'Requires Internet'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="cursor-pointer block py-6 space-y-2">
                    <Camera className="w-8 h-8 text-sky-400 mx-auto" />
                    <span className="block font-semibold text-slate-200">
                      Take Photo or Upload Image
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      Snap wardrobe, kitchen wall, bed, table, TV wall, or bookshelf photo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                )}
              </div>

              {analysisError && (
                <div className="p-3 bg-red-950/50 border border-red-800/80 rounded-xl text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Notice:</p>
                    <p className="text-[11px]">{analysisError}</p>
                  </div>
                </div>
              )}

              {/* Editable Suggested Results Card */}
              {analysisResult && (
                <div className="bg-slate-950 border border-sky-800/60 rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>AI Identification Complete — Review & Edit Measurements</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">18mm/12mm carcass</span>
                  </div>

                  {/* Editable Dimension Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1 font-medium">Unit Name</label>
                      <input
                        type="text"
                        value={editableName}
                        onChange={(e) => setEditableName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-medium">Furniture Type</label>
                      <select
                        value={editableType}
                        onChange={(e) => setEditableType(e.target.value as FurnitureType)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 capitalize"
                      >
                        <option value="wardrobe">Wardrobe</option>
                        <option value="kitchen">Modular Kitchen</option>
                        <option value="tv_unit">TV Unit</option>
                        <option value="cabinet">Cabinet</option>
                        <option value="bed">Bed</option>
                        <option value="table">Table</option>
                        <option value="bookshelf">Bookshelf</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1 font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3 text-sky-400" />
                        Width (in)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={editableWidth}
                        onChange={(e) => setEditableWidth(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sky-400 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1 font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3 text-sky-400" />
                        Height (in)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={editableHeight}
                        onChange={(e) => setEditableHeight(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sky-400 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1 font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3 text-sky-400" />
                        Depth (in)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={editableDepth}
                        onChange={(e) => setEditableDepth(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sky-400 font-mono font-bold"
                      />
                    </div>
                  </div>

                  {analysisResult.carpentryNotes && (
                    <div className="space-y-1">
                      <span className="font-semibold text-slate-300">Carpentry Notes:</span>
                      <p className="text-slate-400 leading-relaxed bg-slate-900/60 p-2.5 rounded border border-slate-800 text-[11px]">
                        {analysisResult.carpentryNotes}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={applyExtractedSpecs}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg"
                    >
                      <span>Apply Verified Specs to 3D Designer</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-slate-300">
                Generate photo-realistic 3D furniture renders using Gemini to present luxury design concepts to your customers.
              </p>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Text Prompt for 3D Concept:</label>
                <textarea
                  rows={3}
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                  placeholder="Describe furniture design, materials, and room lighting..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleRunGeneration}
                  disabled={generating || !isOnline}
                  className="bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-2 shadow"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating Render...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {isOnline ? 'Generate 3D Concept Render' : 'Requires Internet'}
                    </>
                  )}
                </button>
              </div>

              {genError && (
                <div className="p-3 bg-red-950/50 border border-red-800/80 rounded-xl text-red-200 text-[11px]">
                  {genError}
                </div>
              )}

              {generatedImageUrl && (
                <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">Generated 3D Interior Concept:</span>
                    <div className="flex items-center gap-3">
                      {onSaveLocalImage && (
                        <button
                          type="button"
                          onClick={() => {
                            onSaveLocalImage({
                              id: 'ai-' + Date.now(),
                              projectId: activeProjectId,
                              designId: activeDesignId,
                              name: 'AI Concept Render',
                              dataUrl: generatedImageUrl,
                              source: 'ai_concept',
                              createdAt: new Date().toISOString(),
                            });
                          }}
                          className="text-emerald-400 hover:underline font-semibold"
                        >
                          Save to Local Design
                        </button>
                      )}
                      <a
                        href={generatedImageUrl}
                        download="furniture_concept_render.png"
                        className="text-sky-400 hover:underline"
                      >
                        Download Image
                      </a>
                    </div>
                  </div>
                  <img
                    src={generatedImageUrl}
                    alt="AI Concept"
                    className="w-full max-h-72 object-cover rounded-lg border border-slate-700"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
