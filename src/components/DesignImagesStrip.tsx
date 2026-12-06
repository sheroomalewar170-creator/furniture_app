import React, { useRef } from 'react';
import { DesignImageAsset } from '../types/furniture';
import { Camera, Image as ImageIcon, Trash2, Upload, HardDrive } from 'lucide-react';

interface DesignImagesStripProps {
  projectId: string;
  designId: string;
  designName: string;
  images: DesignImageAsset[];
  onSaveImage: (asset: DesignImageAsset) => void;
  onDeleteImage: (id: string) => void;
}

export const DesignImagesStrip: React.FC<DesignImagesStripProps> = ({
  projectId,
  designId,
  designName,
  images,
  onSaveImage,
  onDeleteImage,
}) => {
  const uploadRef = useRef<HTMLInputElement>(null);
  const designImages = images.filter((img) => img.designId === designId);

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (!dataUrl) return;
      onSaveImage({
        id: 'img-' + Date.now(),
        projectId,
        designId,
        name: file.name || `${designName} Photo`,
        dataUrl,
        source: 'uploaded',
        createdAt: new Date().toISOString(),
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCapture3DSnapshot = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-design-canvas="true"]');
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      onSaveImage({
        id: 'snap-' + Date.now(),
        projectId,
        designId,
        name: `${designName} 3D View`,
        dataUrl,
        source: 'snapshot_3d',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Could not capture 3D snapshot:', err);
    }
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
          <HardDrive className="w-3.5 h-3.5 text-sky-400" />
          <span>Local Photos &amp; 3D Snapshots ({designImages.length})</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCapture3DSnapshot}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white border border-slate-700 transition text-[11px] font-medium"
          >
            <Camera className="w-3 h-3" />
            <span>Save 3D Snapshot</span>
          </button>

          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white border border-slate-700 transition text-[11px] font-medium"
          >
            <Upload className="w-3 h-3" />
            <span>Save Site Photo</span>
          </button>
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            onChange={handleUploadPhoto}
            className="hidden"
          />
        </div>
      </div>

      {designImages.length === 0 ? (
        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 py-1">
          <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
          <span>Photos and 3D snapshots are stored locally in offline database—no internet needed.</span>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {designImages.map((img) => (
            <div
              key={img.id}
              className="group relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950 aspect-[4/3]"
            >
              <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 py-1 flex items-center justify-between gap-1">
                <span className="text-[9px] text-slate-200 truncate">{img.name}</span>
                <button
                  type="button"
                  onClick={() => onDeleteImage(img.id)}
                  className="text-slate-300 hover:text-red-400 p-0.5 shrink-0"
                  title="Delete Local Image"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
