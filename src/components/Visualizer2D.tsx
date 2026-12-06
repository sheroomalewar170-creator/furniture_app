import React, { useState } from 'react';
import { FurnitureDesign } from '../types/furniture';
import { formatInches, getKitchenLinearRunInches } from '../utils/cuttingListEngine';
import { Ruler } from 'lucide-react';

interface Visualizer2DProps {
  design: FurnitureDesign;
}

export const Visualizer2D: React.FC<Visualizer2DProps> = ({ design }) => {
  const [viewMode, setViewMode] = useState<'internal' | 'front_shutters'>('internal');

  const W = design.widthInches;
  const H = design.heightInches;
  const D = design.depthInches;
  const carcassMm = design.carcassBoardThickness === 12 ? 12 : 18;
  const boardThick = carcassMm / 25.4;

  const pad = 40;
  const svgW = W + pad * 2;
  const svgH = (design.type === 'kitchen' ? Math.max(H + 46, 84) : H) + pad * 2;

  const skirtingH = 3.0;
  const effectiveH = Math.max(10, H - skirtingH);

  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-xl p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-slate-200">2D Technical Elevation &amp; Section Drawing</h3>
        </div>
        <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs self-start sm:self-auto">
          <button
            onClick={() => setViewMode('internal')}
            className={`px-2.5 py-1 rounded transition font-medium ${
              viewMode === 'internal' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {design.type === 'kitchen' ? 'Floor Plan + Section' : 'Internal Section Layout'}
          </button>
          <button
            onClick={() => setViewMode('front_shutters')}
            className={`px-2.5 py-1 rounded transition font-medium ${
              viewMode === 'front_shutters' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Front Elevation Shutters
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto bg-slate-950/60 rounded-lg p-2 border border-slate-800 flex justify-center">
        <svg
          viewBox={`-${pad} -${pad} ${svgW} ${svgH}`}
          className="w-full max-w-2xl h-auto select-none"
          style={{ minHeight: '300px' }}
        >
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
            </marker>
            <pattern id="gridPattern" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1e293b" strokeWidth="0.5" />
            </pattern>
            <pattern id="woodHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#475569" strokeWidth="1" opacity="0.4" />
            </pattern>
          </defs>

          <rect x={-pad} y={-pad} width={svgW} height={svgH} fill="url(#gridPattern)" />

          {design.type === 'kitchen' ? (
            <g>
              {(() => {
                const kCfg = design.kitchenConfig;
                const wallH = kCfg?.wallCabinetHeightInches || 28;
                const gap = 18;
                const totalElevH = H + gap + wallH;
                const upperShutters = kCfg?.upperShuttersCount || 4;
                const lowerShutters = kCfg?.lowerShuttersCount || 4;
                return (
                  <g>
                    {/* Upper Wall Cabinets */}
                    {kCfg?.hasWallCabinets !== false && (
                      <g>
                        <rect x={0} y={0} width={W} height={wallH} fill="#0f172a" stroke="#38bdf8" strokeWidth="0.8" />
                        {Array.from({ length: upperShutters }).map((_, i) => (
                          <rect
                            key={`u-${i}`}
                            x={i * (W / upperShutters) + 0.4}
                            y={0.4}
                            width={W / upperShutters - 0.8}
                            height={wallH - 0.8}
                            fill="#1e293b"
                            stroke="#818cf8"
                            strokeWidth="0.5"
                          />
                        ))}
                        <text x={W / 2} y={wallH / 2} textAnchor="middle" fill="#f8fafc" fontSize="3">
                          UPPER WALL CABINETS ({upperShutters} Shutters • {wallH}&quot;H)
                        </text>
                      </g>
                    )}

                    {/* Backsplash */}
                    <text x={W / 2} y={wallH + gap / 2 + 1} textAnchor="middle" fill="#64748b" fontSize="2.5">
                      18&quot; Tile Backsplash Clearance • Layout: {(kCfg?.layoutType || 'l_shaped').replace('_', ' ').toUpperCase()}
                    </text>

                    {/* Lower Base Cabinets */}
                    {kCfg?.hasLowerCabinets !== false && (
                      <g>
                        <rect x={0} y={wallH + gap} width={W} height={H} fill="#0f172a" stroke="#38bdf8" strokeWidth="0.8" />
                        <rect x={0} y={wallH + gap} width={W} height={1.5} fill="#334155" stroke="#94a3b8" strokeWidth="0.4" />
                        {Array.from({ length: lowerShutters }).map((_, i) => (
                          <rect
                            key={`l-${i}`}
                            x={i * (W / lowerShutters) + 0.4}
                            y={wallH + gap + 1.8}
                            width={W / lowerShutters - 0.8}
                            height={H - 5.8}
                            fill="#1e293b"
                            stroke="#38bdf8"
                            strokeWidth="0.5"
                          />
                        ))}
                        <text x={W / 2} y={wallH + gap + H / 2} textAnchor="middle" fill="#f8fafc" fontSize="3">
                          LOWER BASE CABINETS ({lowerShutters} Shutters + {kCfg?.tandemDrawersCount || 3} Drawers)
                        </text>
                      </g>
                    )}

                    <text x={0} y={totalElevH + 14} fill="#94a3b8" fontSize="2.8" fontFamily="sans-serif">
                      Total Linear Run: {formatInches(getKitchenLinearRunInches(design))} &bull; {carcassMm}mm BWR Carcass / {design.backBoardThickness}mm Back
                    </text>
                  </g>
                );
              })()}
            </g>
          ) : design.type === 'table' ? (
            <g>
              {/* Table Top */}
              <rect x={0} y={0} width={W} height={1.5} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.8" />
              {/* Left & Right Legs */}
              <rect x={1} y={1.5} width={2.2} height={H - 1.5} fill="#1e293b" stroke="#38bdf8" strokeWidth="0.6" />
              <rect x={W - 3.2} y={1.5} width={2.2} height={H - 1.5} fill="#1e293b" stroke="#38bdf8" strokeWidth="0.6" />
              {/* Apron / Drawers */}
              {(design.tableConfig?.drawersCount || 0) > 0 &&
                Array.from({ length: design.tableConfig?.drawersCount || 2 }).map((_, i) => {
                  const count = design.tableConfig?.drawersCount || 2;
                  const dw = (W - 7) / count;
                  return (
                    <g key={i}>
                      <rect x={3.5 + i * dw} y={1.8} width={dw - 0.5} height={5.5} fill="#0f172a" stroke="#fbbf24" strokeWidth="0.6" />
                      <text x={3.5 + i * dw + dw / 2} y={5} textAnchor="middle" fill="#cbd5e1" fontSize="2.2">
                        Drawer {i + 1}
                      </text>
                    </g>
                  );
                })}
              <text x={W / 2} y={H / 2 + 4} textAnchor="middle" fill="#94a3b8" fontSize="3">
                {design.tableConfig?.tableStyle?.toUpperCase() || 'STUDY'} TABLE ({carcassMm}mm Board)
              </text>
            </g>
          ) : (
            <g>
              {/* Outer Carcass Bounds */}
              <rect x={0} y={0} width={W} height={H} fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
              <rect x={0} y={0} width={boardThick} height={H} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.4" />
              <rect x={W - boardThick} y={0} width={boardThick} height={H} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.4" />
              <rect x={boardThick} y={0} width={W - 2 * boardThick} height={boardThick} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.4" />
              <rect x={boardThick} y={effectiveH - boardThick} width={W - 2 * boardThick} height={boardThick} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.4" />

              <rect x={boardThick} y={effectiveH} width={W - 2 * boardThick} height={skirtingH} fill="#334155" stroke="#64748b" strokeWidth="0.5" />
              <text x={W / 2} y={effectiveH + skirtingH / 2 + 1} textAnchor="middle" fill="#94a3b8" fontSize="2.2" fontFamily="sans-serif">
                3&quot; Skirting Kickboard
              </text>

              {viewMode === 'front_shutters' ? (
                <g>
                  {design.type === 'wardrobe' && (
                    <>
                      {Array.from({ length: design.wardrobeConfig?.sections || 3 }).map((_, i) => {
                        const sections = design.wardrobeConfig?.sections || 3;
                        const doorW = W / sections;
                        const dx = i * doorW;
                        return (
                          <g key={i}>
                            <rect x={dx + 0.3} y={0.3} width={doorW - 0.6} height={effectiveH - 0.6} fill="#1e293b" stroke="#38bdf8" strokeWidth="0.6" rx="0.5" />
                            <line x1={dx + doorW - 2} y1={effectiveH / 2 - 4} x2={dx + doorW - 2} y2={effectiveH / 2 + 4} stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" />
                            <text x={dx + doorW / 2} y={effectiveH / 2} textAnchor="middle" fill="#cbd5e1" fontSize="3" fontFamily="sans-serif">
                              Door {i + 1} ({formatInches(doorW - 0.6)})
                            </text>
                          </g>
                        );
                      })}
                    </>
                  )}
                  {design.type === 'bed' && (
                    <g>
                      <rect x={2} y={2} width={W - 4} height={H * 0.7} fill="#1e293b" stroke="#38bdf8" strokeWidth="0.8" rx="1" />
                      <text x={W / 2} y={H * 0.4} textAnchor="middle" fill="#f8fafc" fontSize="3.2" fontWeight="bold">
                        BED HEADBOARD ({formatInches(W)})
                      </text>
                    </g>
                  )}
                  {design.type !== 'wardrobe' && design.type !== 'bed' && (
                    <g>
                      <rect x={2} y={2} width={W - 4} height={effectiveH - 4} fill="#1e293b" stroke="#38bdf8" strokeWidth="0.8" />
                      <text x={W / 2} y={effectiveH / 2} textAnchor="middle" fill="#f8fafc" fontSize="3.2">
                        Front Shutter Facade ({design.name})
                      </text>
                    </g>
                  )}
                </g>
              ) : (
                <g>
                  {design.type === 'wardrobe' && (
                    <>
                      {Array.from({ length: (design.wardrobeConfig?.sections || 3) - 1 }).map((_, i) => {
                        const sections = design.wardrobeConfig?.sections || 3;
                        const internalW = W - 2 * boardThick;
                        const secW = (internalW - (sections - 1) * boardThick) / sections;
                        const vx = boardThick + (i + 1) * secW + i * boardThick;
                        return (
                          <rect key={i} x={vx} y={boardThick} width={boardThick} height={effectiveH - 2 * boardThick} fill="url(#woodHatch)" stroke="#38bdf8" strokeWidth="0.4" />
                        );
                      })}
                      {Array.from({ length: design.wardrobeConfig?.shelvesCount || 6 }).map((_, s) => {
                        const sections = design.wardrobeConfig?.sections || 3;
                        const internalW = W - 2 * boardThick;
                        const secW = (internalW - (sections - 1) * boardThick) / sections;
                        const secIndex = s % sections;
                        const shelfX = boardThick + secIndex * (secW + boardThick);
                        const row = Math.floor(s / sections) + 1;
                        const shelfY = boardThick + (row * (effectiveH - 2 * boardThick)) / (Math.ceil((design.wardrobeConfig?.shelvesCount || 6) / sections) + 1);
                        return (
                          <g key={s}>
                            <rect x={shelfX} y={shelfY} width={secW} height={boardThick} fill="#64748b" stroke="#38bdf8" strokeWidth="0.3" />
                            <text x={shelfX + secW / 2} y={shelfY - 1} textAnchor="middle" fill="#94a3b8" fontSize="2">
                              {carcassMm}mm Shelf
                            </text>
                          </g>
                        );
                      })}
                    </>
                  )}
                  {design.type !== 'wardrobe' && (
                    <>
                      <rect x={boardThick + 3} y={boardThick + 3} width={W - 2 * boardThick - 6} height={effectiveH - 2 * boardThick - 6} fill="#1e293b" stroke="#64748b" strokeWidth="0.5" strokeDasharray="2,2" />
                      <text x={W / 2} y={effectiveH / 2} textAnchor="middle" fill="#38bdf8" fontSize="3.2" fontFamily="sans-serif">
                        {design.type.replace('_', ' ').toUpperCase()} ({carcassMm}mm Carcass)
                      </text>
                    </>
                  )}
                </g>
              )}
            </g>
          )}

          {/* Width Dimension Line */}
          <line x1={0} y1={-12} x2={W} y2={-12} stroke="#38bdf8" strokeWidth="0.75" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <rect x={W / 2 - 14} y={-17} width={28} height={7} fill="#0f172a" rx="1" />
          <text x={W / 2} y={-12.5} textAnchor="middle" fill="#38bdf8" fontSize="3.2" fontWeight="bold" fontFamily="sans-serif">
            WIDTH: {formatInches(W)}
          </text>

          {/* Height Dimension Line */}
          <line x1={W + 14} y1={0} x2={W + 14} y2={H} stroke="#38bdf8" strokeWidth="0.75" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <rect x={W + 7} y={H / 2 - 6} width={28} height={8} fill="#0f172a" rx="1" />
          <text x={W + 19} y={H / 2} textAnchor="middle" fill="#38bdf8" fontSize="3.2" fontWeight="bold" fontFamily="sans-serif">
            H: {formatInches(H)}
          </text>

          {design.type !== 'kitchen' && (
            <text x={0} y={H + 16} fill="#94a3b8" fontSize="2.8" fontFamily="sans-serif">
              Depth: {formatInches(D)} &bull; Board Thickness: {carcassMm}mm Carcass / {design.backBoardThickness}mm Back
            </text>
          )}
        </svg>
      </div>
    </div>
  );
};
