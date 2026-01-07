import { useState, useEffect } from 'react';
import { historyApi } from '@/services/api';
import AppLayout from '@/components/layout/AppLayout';
import { ImagePreviewModal } from '@/components/common/ImagePreview';
import { 
  Calendar, 
  Image, 
  Trash2, 
  Download, 
  Eye, 
  Clock, 
  Filter,
  Search,
  LayoutGrid,
  List,
  Newspaper,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2
} from 'lucide-react';

interface HistoryItem {
  id: string;
  title: string;
  news_count: number;
  image_count: number;
  template_id: string;
  template_name: string;
  created_at: string;
  thumbnail_url: string | null;
  images: string[];
  status: string;
}

const History = () => {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 12;

  useEffect(() => {
    loadHistory();
  }, [page]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await historyApi.getHistory(page, pageSize);
      setItems(data.items);
      setTotal(data.total);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定删除这条记录吗？')) return;
    
    try {
      await historyApi.deleteHistory(id);
      setItems(items.filter(item => item.id !== id));
      setTotal(total - 1);
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes <= 1 ? '刚刚' : `${minutes} 分钟前`;
      }
      return `${hours} 小时前`;
    } else if (days === 1) {
      return '昨天';
    } else if (days < 7) {
      return `${days} 天前`;
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    }
  };

  const filteredItems = items.filter(item => 
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.template_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(total / pageSize);

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">创作历史</h1>
            <p className="text-text-secondary text-sm mt-1">共 {total} 条记录</p>
          </div>
          <div className="flex items-center gap-3">
            {/* 搜索 */}
            <div className="relative">
              <input
                type="text"
                placeholder="搜索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-48 h-9 pl-9 pr-3 text-sm bg-white/5 border border-border rounded-lg text-white placeholder-text-secondary focus:outline-none focus:border-primary transition-colors"
              />
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            </div>
            
            {/* 视图切换 */}
            <div className="flex items-center bg-white/5 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-secondary hover:text-white'}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-text-secondary hover:text-white'}`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* 内容区域 */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-text-secondary">
            <Image size={48} className="mb-4 opacity-50" />
            <p className="text-lg">暂无历史记录</p>
            <p className="text-sm mt-1">开始创作后，记录将自动保存在这里</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="glass-card rounded-xl overflow-hidden cursor-pointer group hover:ring-1 hover:ring-primary/50 transition-all duration-300"
              >
                {/* 缩略图 */}
                <div className="aspect-video bg-slate-800 relative overflow-hidden">
                  {item.thumbnail_url ? (
                    <img 
                      src={`http://localhost:8001${item.thumbnail_url}`} 
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Image size={32} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  {/* 悬浮操作 */}
                  <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSelectedItem(item); }}
                      className="p-1.5 bg-black/50 rounded-lg text-white hover:bg-primary transition-colors"
                    >
                      <Eye size={14} />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(item.id, e)}
                      className="p-1.5 bg-black/50 rounded-lg text-white hover:bg-red-500 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                
                {/* 信息 */}
                <div className="p-3">
                  <h3 className="font-medium text-white text-sm truncate">{item.title}</h3>
                  <div className="flex items-center justify-between mt-2 text-xs text-text-secondary">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Newspaper size={12} />
                        {item.news_count}条
                      </span>
                      <span className="flex items-center gap-1">
                        <Image size={12} />
                        {item.image_count}张
                      </span>
                    </div>
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {formatDate(item.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="glass-card rounded-lg p-4 cursor-pointer hover:ring-1 hover:ring-primary/50 transition-all flex items-center gap-4"
              >
                {/* 缩略图 */}
                <div className="w-16 h-12 bg-slate-800 rounded-lg overflow-hidden flex-shrink-0">
                  {item.thumbnail_url ? (
                    <img 
                      src={`http://localhost:8001${item.thumbnail_url}`} 
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Image size={16} />
                    </div>
                  )}
                </div>
                
                {/* 信息 */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-white text-sm truncate">{item.title}</h3>
                  <p className="text-xs text-text-secondary mt-0.5">{item.template_name}</p>
                </div>
                
                {/* 统计 */}
                <div className="flex items-center gap-4 text-xs text-text-secondary flex-shrink-0">
                  <span className="flex items-center gap-1">
                    <Newspaper size={12} />
                    {item.news_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <Image size={12} />
                    {item.image_count}
                  </span>
                  <span className="flex items-center gap-1 w-20">
                    <Clock size={12} />
                    {formatDate(item.created_at)}
                  </span>
                </div>
                
                {/* 操作 */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button 
                    onClick={(e) => handleDelete(item.id, e)}
                    className="p-2 text-text-secondary hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 text-text-secondary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm text-text-secondary">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 text-text-secondary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {/* 详情弹窗 */}
      {selectedItem && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div 
            className="glass-card rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div>
                <h2 className="font-bold text-white text-lg">{selectedItem.title}</h2>
                <p className="text-sm text-text-secondary mt-0.5">
                  {new Date(selectedItem.created_at).toLocaleString('zh-CN')} · {selectedItem.template_name}
                </p>
              </div>
              <button 
                onClick={() => setSelectedItem(null)}
                className="p-2 text-text-secondary hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* 图片列表 */}
            <div className="p-4 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedItem.images.map((url, idx) => {
                  const fullUrl = url.startsWith('http') ? url : `http://localhost:8001${url}`;
                  
                  const handleDownload = async (e: React.MouseEvent) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // 判断是否是本地图片（可以直接 fetch）
                    const isLocalImage = fullUrl.includes('localhost') || fullUrl.startsWith('/');
                    
                    if (isLocalImage) {
                      try {
                        const response = await fetch(fullUrl, { mode: 'cors' });
                        if (!response.ok) throw new Error('Fetch failed');
                        const blob = await response.blob();
                        const blobUrl = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = blobUrl;
                        link.download = `image_${idx + 1}.png`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        window.URL.revokeObjectURL(blobUrl);
                        return;
                      } catch (error) {
                        console.error('Direct download failed, trying proxy:', error);
                      }
                    }
                    
                    // 对于外部图片，尝试通过后端代理下载
                    try {
                      const proxyUrl = `http://localhost:8001/api/v1/assets/proxy-download?url=${encodeURIComponent(fullUrl)}&filename=image_${idx + 1}.png`;
                      const link = document.createElement('a');
                      link.href = proxyUrl;
                      link.download = `image_${idx + 1}.png`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } catch (error) {
                      console.error('Proxy download failed:', error);
                      // 最后的备用方案：新窗口打开
                      window.open(fullUrl, '_blank');
                    }
                  };
                  
                  const handlePreview = (e: React.MouseEvent) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setPreviewImage(fullUrl);
                  };
                  
                  return (
                    <div key={idx} className="relative group rounded-lg overflow-hidden">
                      <img 
                        src={fullUrl} 
                        alt={`Image ${idx + 1}`}
                        className="w-full rounded-lg cursor-pointer"
                        onClick={handlePreview}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 pointer-events-none">
                        <button 
                          onClick={handlePreview}
                          className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors pointer-events-auto"
                          title="预览"
                        >
                          <Eye size={18} className="text-white" />
                        </button>
                        <button 
                          onClick={handleDownload}
                          className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors pointer-events-auto"
                          title="下载"
                        >
                          <Download size={18} className="text-white" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 图片预览弹窗 */}
      {previewImage && (
        <ImagePreviewModal 
          src={previewImage} 
          onClose={() => setPreviewImage(null)} 
        />
      )}
    </AppLayout>
  );
};

export default History;
