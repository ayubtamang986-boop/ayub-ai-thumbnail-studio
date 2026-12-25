import { useRef, useState } from 'react';
import { Upload, X, UserCircle2 } from 'lucide-react';

interface PhotoUploaderProps {
  photoDataUrl: string | null;
  photoName: string;
  onUpload: (dataUrl: string, fileName: string) => void;
  onRemove: () => void;
  onError: (msg: string) => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

export function PhotoUploader({
  photoDataUrl,
  photoName,
  onUpload,
  onRemove,
  onError,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onError('Please upload a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > MAX_BYTES) {
      onError('Photo must be smaller than 6 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpload(reader.result, file.name);
      }
    };
    reader.onerror = () => {
      onError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!photoDataUrl ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-[118px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
            dragging
              ? 'border-blue-400 bg-blue-500/10'
              : 'border-white/[0.14] bg-[#090B12] hover:border-violet-400/60 hover:bg-[#0F1322]'
          }`}
        >
          <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600/25 to-blue-600/25 text-violet-300">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-white">
            Upload personal photo
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Optional · JPG, PNG, or WebP up to 6 MB
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.1] bg-[#090B12] p-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-violet-400/40 bg-[#121626]">
              <img
                src={photoDataUrl}
                alt="Uploaded personal photo preview"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <UserCircle2 className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <span className="truncate">{photoName || 'Uploaded photo'}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Ready for subject lighting & framing
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-1.5 cursor-pointer text-xs font-medium text-violet-300 transition-colors hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
              >
                Replace photo
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove uploaded photo"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
