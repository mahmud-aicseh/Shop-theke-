import {useEffect, useState} from 'react';
import {Check, Copy, Plus, Search, Trash2, Upload} from 'lucide-react';
import {
  deleteMediaAsset,
  fetchMediaLibrary,
  saveMediaAsset,
  seedStudioMediaToCloud,
  uploadImageFile,
} from '../../lib/storeService';
import {MediaAsset} from '../../types';

interface AdminMediaViewProps {
  onNotify: (msg: string) => void;
}

export function AdminMediaView({onNotify}: AdminMediaViewProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [showUrlForm, setShowUrlForm] = useState(false);

  const loadMedia = async () => {
    setLoading(true);
    try {
      const list = await fetchMediaLibrary();
      setAssets(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const url = await uploadImageFile(file);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '');
        const asset: MediaAsset = {
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle || 'Uploaded Image',
          altText: cleanTitle || 'Storefront media asset',
          url,
          source: 'upload',
        };
        await saveMediaAsset(asset);
      }
      await loadMedia();
      onNotify('Media uploaded to library.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || !titleInput.trim()) return;
    const asset: MediaAsset = {
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: titleInput.trim(),
      altText: titleInput.trim(),
      url: urlInput.trim(),
      source: 'url',
    };
    await saveMediaAsset(asset);
    setUrlInput('');
    setTitleInput('');
    setShowUrlForm(false);
    await loadMedia();
    onNotify('External media added.');
  };

  const handleSeedStudio = async () => {
    setUploading(true);
    try {
      await seedStudioMediaToCloud();
      await loadMedia();
      onNotify('Studio assets indexed in Media Library.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (asset: MediaAsset) => {
    navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (asset: MediaAsset) => {
    await deleteMediaAsset(asset.id);
    setAssets((prev) => prev.filter((a) => a.id !== asset.id));
    onNotify(`Removed ${asset.title} from Media Library.`);
  };

  const filtered = assets.filter((a) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) || a.url.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#141413]">
            Media Library
          </h1>
          <p className="mt-1 text-sm text-[#575753]">
            Upload product photography, index external URLs, and copy asset
            paths across your catalog and pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSeedStudio}
            disabled={uploading}
            className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]"
          >
            Index Studio Photos
          </button>
          <button
            type="button"
            onClick={() => setShowUrlForm((v) => !v)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#E5E5E2] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add by URL
          </button>
          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading...' : 'Upload Media'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={handleUploadFiles}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {showUrlForm && (
        <form
          onSubmit={handleAddExternalUrl}
          className="grid grid-cols-1 gap-3 border border-[#E5E5E2] bg-white p-4 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Asset title (e.g. Ceramic Bowl Hero)"
            className="min-h-[38px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] sm:col-span-4"
          />
          <input
            type="text"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="/uploads/... or https://..."
            className="min-h-[38px] border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] sm:col-span-6"
          />
          <button
            type="submit"
            className="min-h-[38px] cursor-pointer bg-[#141413] px-4 text-xs font-medium text-white hover:bg-[#2C4A3E] sm:col-span-2"
          >
            Save Asset
          </button>
        </form>
      )}

      <div className="flex items-center justify-between gap-4 border border-[#E5E5E2] bg-white p-4">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#575753]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search media library..."
            className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-3 pl-9 text-xs text-[#141413]"
          />
        </div>
        <span className="text-xs text-[#575753] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'file' : 'files'}
        </span>
      </div>

      {loading ? (
        <div className="border border-[#E5E5E2] bg-white p-12 text-center text-xs text-[#575753]">
          Loading media library...
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#E5E5E2] bg-white p-12 text-center">
          <p className="font-display text-2xl font-medium text-[#141413]">
            No media files indexed yet
          </p>
          <p className="mt-2 text-xs text-[#575753]">
            Upload images from your device or index the built-in studio
            photography.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col border border-[#E5E5E2] bg-white"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F2F2F0]">
                <img
                  src={asset.url}
                  alt={asset.altText || asset.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <p className="truncate text-xs font-semibold text-[#141413]">
                    {asset.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#575753]">
                    {asset.source} · {asset.url}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#F0F0EC] pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(asset)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#141413] hover:text-[#2C4A3E]"
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2C4A3E]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy URL
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(asset)}
                    aria-label={`Delete ${asset.title}`}
                    className="cursor-pointer p-1 text-[#575753] hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
