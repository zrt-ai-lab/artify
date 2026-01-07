import { useState, useEffect, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  Search, 
  Upload, 
  Image, 
  Trash2, 
  Download,
  Grid,
  List,
  Loader2,
  Link,
  X,
  Copy,
  Check
} from 'lucide-react';
import Button from '@/components/common/Button';
import api from '@/services/api';

interface Asset {
  id: string;
  name: string;
  type: string;
  url: string;
  external_url?: string;
  size: number;
  created_at: string;
}

const Assets = () => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlName, setUrlName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const response = await api.get('/assets');
      setAssets(response.data.items);
    } catch (error) {
      console.error('Failed to load assets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        await api.post('/assets/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      await loadAssets();
    } catch (error) {
      console.error('Upload failed:', error);
      alert('上传失败，请重试');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddByUrl = async () => {
    if (!urlInput.trim()) {
      alert('请输入图片 URL 地址');
      return;
    }

    setUploading(true);
    try {
      await api.post('/assets/add-by-url', {
        url: urlInput.trim(),
        name: urlName.trim() || '外部图片'
      });
      await loadAssets();
      setShowUrlModal(false);
      setUrlInput('');
      setUrlName('');
    } catch (error) {
      console.error('Add by URL failed:', error);
      alert('添加失败，请检查 URL 是否正确');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = (asset: Asset) => {
    const urlToCopy = asset.external_url || `http://localhost:8001${asset.url}`;
    navigator.clipboard.writeText(urlToCopy);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除这个素材吗？')) return;
    try {
      await api.delete(`/assets/${id}`);
      setAssets(assets.filter(a => a.id !== id));
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const handleDownload = async (asset: Asset) => {
    try {
      const downloadUrl = asset.external_url || `http://localhost:8001${asset.url}`;
      const response = await fetch(downloadUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = asset.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  const filteredAssets = assets.filter(asset => 
    asset.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getImageUrl = (asset: Asset) => {
    return asset.external_url || `http://localhost:8001${asset.url}`;
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">素材库</h1>
            <p className="text-text-secondary text-sm mt-1">管理您的图片素材，共 {assets.length} 个</p>
          </div>
          <div className="flex gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleUpload}
              className="hidden"
            />
            <Button 
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={18} /> 本地文件
            </Button>
            <Button 
              onClick={() => setShowUrlModal(true)}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> 添加中...
                </>
              ) : (
                <>
                  <Link size={18} /> 添加 URL 素材
                </>
              )}
            </Button>
          </div>
        </div>

        {/* 工具栏 */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="relative">
            <input
              type="text"
              placeholder="搜索素材..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 h-10 pl-10 pr-4 bg-white/5 border border-border rounded-lg text-white placeholder-text-secondary focus:outline-none focus:border-primary"
            />
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          </div>

          <div className="flex items-center bg-white/5 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-secondary hover:text-white'}`}
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-text-secondary hover:text-white'}`}
            >
              <List size={16} />
            </button>
          </div>
        </div>

        {/* 素材列表 */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="text-center py-12 glass-card rounded-xl">
            <Image size={48} className="mx-auto text-slate-600 mb-4" />
            <p className="text-text-secondary">暂无素材</p>
            <p className="text-sm text-text-secondary mt-1">点击上方按钮上传图片或添加 URL</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="glass-card rounded-xl overflow-hidden group cursor-pointer hover:ring-1 hover:ring-primary/50 transition-all"
              >
                <div className="aspect-square bg-slate-800 relative overflow-hidden">
                  <img 
                    src={getImageUrl(asset)} 
                    alt={asset.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button 
                      onClick={() => handleCopyUrl(asset)}
                      className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                      title="复制 URL"
                    >
                      {copiedId === asset.id ? (
                        <Check size={16} className="text-green-400" />
                      ) : (
                        <Copy size={16} className="text-white" />
                      )}
                    </button>
                    <button 
                      onClick={() => handleDownload(asset)}
                      className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                      title="下载"
                    >
                      <Download size={16} className="text-white" />
                    </button>
                    <button 
                      onClick={() => handleDelete(asset.id)}
                      className="p-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition-colors"
                      title="删除"
                    >
                      <Trash2 size={16} className="text-red-400" />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-sm text-white truncate">{asset.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-text-secondary">{formatSize(asset.size)}</p>
                    {asset.external_url && (
                      <span className="text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded">URL</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-4 text-text-secondary font-medium">名称</th>
                  <th className="text-left p-4 text-text-secondary font-medium">大小</th>
                  <th className="text-left p-4 text-text-secondary font-medium">日期</th>
                  <th className="text-right p-4 text-text-secondary font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map((asset) => (
                  <tr key={asset.id} className="border-b border-border/50 hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-800">
                          <img src={getImageUrl(asset)} alt={asset.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <span className="text-white">{asset.name}</span>
                          {asset.external_url && (
                            <span className="ml-2 text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded">URL</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-text-secondary">{formatSize(asset.size)}</td>
                    <td className="p-4 text-text-secondary">{formatDate(asset.created_at)}</td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleCopyUrl(asset)}
                        className="p-2 text-text-secondary hover:text-white transition-colors"
                        title="复制 URL"
                      >
                        {copiedId === asset.id ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                      </button>
                      <button 
                        onClick={() => handleDownload(asset)}
                        className="p-2 text-text-secondary hover:text-white transition-colors"
                      >
                        <Download size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(asset.id)}
                        className="p-2 text-text-secondary hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* URL 添加弹窗 */}
      {showUrlModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setShowUrlModal(false)}
        >
          <div 
            className="bg-[#1a1a2e] border border-border rounded-2xl p-6 w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Link size={24} className="text-primary" />
                <h2 className="text-xl font-bold text-white">通过 URL 添加素材</h2>
              </div>
              <button onClick={() => setShowUrlModal(false)} className="text-text-secondary hover:text-white">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-text-secondary mb-2 block">图片 URL 地址 *</label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/image.png"
                  className="w-full px-4 py-3 bg-white/5 border border-border rounded-xl text-white placeholder-text-secondary focus:outline-none focus:border-primary"
                />
                <p className="text-xs text-text-secondary mt-2">
                  输入图片的完整 URL 地址，大模型生图时会使用此地址
                </p>
              </div>
              
              <div>
                <label className="text-sm text-text-secondary mb-2 block">素材名称</label>
                <input
                  type="text"
                  value={urlName}
                  onChange={(e) => setUrlName(e.target.value)}
                  placeholder="为素材命名（可选）"
                  className="w-full px-4 py-3 bg-white/5 border border-border rounded-xl text-white placeholder-text-secondary focus:outline-none focus:border-primary"
                />
              </div>

              {urlInput && (
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">预览</label>
                  <div className="aspect-video bg-slate-800 rounded-xl overflow-hidden">
                    <img 
                      src={urlInput} 
                      alt="Preview" 
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button variant="ghost" onClick={() => setShowUrlModal(false)} className="flex-1">
                取消
              </Button>
              <Button 
                onClick={handleAddByUrl} 
                disabled={!urlInput.trim() || uploading}
                loading={uploading}
                className="flex-1"
              >
                添加素材
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default Assets;
