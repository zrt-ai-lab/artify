import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Loader2, FileText, Image as ImageIcon, Package, RotateCcw, FilePlus, RefreshCw, Edit3, Check } from 'lucide-react';
import api, { pptApi } from '@/services/api';
import { PPTOutline, GeneratedSlide, StyleSelection } from './index';

// PPT 编辑通信频道
const PPT_EDIT_CHANNEL = 'ppt-edit-channel';

interface PPTResultStepProps {
  outline: PPTOutline;
  styleSelection: StyleSelection;
  extraRequirements: string;
  generatedSlides: GeneratedSlide[];
  onGenerated: (slides: GeneratedSlide[]) => void;
  onBack: () => void;
  onReset: () => void;
}

const PPTResultStep = ({ outline, styleSelection, extraRequirements, generatedSlides, onGenerated, onBack, onReset }: PPTResultStepProps) => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [exporting, setExporting] = useState<string | null>(null);
  // 改为 Set 支持多个页面同时重新生成
  const [regeneratingPages, setRegeneratingPages] = useState<Set<number>>(new Set());
  const hasGenerated = useRef(false);
  // 用于追踪最新的 slides 状态
  const slidesRef = useRef(generatedSlides);
  // 用于显示回填成功提示
  const [updatedPage, setUpdatedPage] = useState<number | null>(null);

  const slides = generatedSlides;
  const currentSlide = slides.find(s => s.page === currentPage);

  // 同步 slidesRef
  useEffect(() => {
    slidesRef.current = generatedSlides;
  }, [generatedSlides]);

  // 监听 BroadcastChannel 接收图解空间编辑完成的消息
  useEffect(() => {
    const channel = new BroadcastChannel(PPT_EDIT_CHANNEL);
    
    channel.onmessage = (event) => {
      const { type, page, newUrl } = event.data;
      if (type === 'UPDATE_SLIDE' && page && newUrl) {
        // 更新对应页面的图片
        const currentSlides = slidesRef.current;
        const updatedSlides = currentSlides.map(s => 
          s.page === page ? { ...s, url: newUrl.replace('http://localhost:8001', '') } : s
        );
        onGenerated(updatedSlides);
        
        // 跳转到更新的页面
        setCurrentPage(page);
        
        // 显示成功提示
        setUpdatedPage(page);
        setTimeout(() => setUpdatedPage(null), 3000);
      }
    };

    return () => {
      channel.close();
    };
  }, [onGenerated]);

  useEffect(() => {
    if (!hasGenerated.current && slides.length === 0) {
      hasGenerated.current = true;
      handleGenerate();
    }
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setProgress(0);
    let progressRef = { current: 0 };
    const progressInterval = setInterval(() => { progressRef.current = Math.min(progressRef.current + 0.95, 95); setProgress(Math.floor(progressRef.current)); }, 300);
    try {
      const response = await api.post('/ppt/generate', { slides: outline.slides, style_type: styleSelection.type, style_id: styleSelection.styleId, template_url: styleSelection.templateUrl || null, extra_requirements: extraRequirements || null });
      clearInterval(progressInterval);
      for (let i = 1; i <= 10; i++) { await new Promise(r => setTimeout(r, 30)); setProgress(Math.floor(progressRef.current + (100 - progressRef.current) * i / 10)); }
      onGenerated(response.data.images);
      setCurrentPage(1);
    } catch { alert('生成失败'); } finally { setLoading(false); }
  };

  // 重新生成单张幻灯片 - 支持并发
  const handleRegenerateSlide = async (page: number) => {
    const slideContent = outline.slides.find(s => s.page === page);
    if (!slideContent) return;
    
    // 如果该页已经在生成中，忽略
    if (regeneratingPages.has(page)) return;
    
    // 添加到正在生成的集合
    setRegeneratingPages(prev => new Set(prev).add(page));
    
    try {
      const result = await pptApi.regenerateSlide({
        slide: slideContent,
        style_type: styleSelection.type,
        style_id: styleSelection.styleId,
        template_url: styleSelection.templateUrl,
        extra_requirements: extraRequirements,
        outline: outline
      });
      
      // 使用 ref 获取最新的 slides 状态，避免闭包问题
      const currentSlides = slidesRef.current;
      const updatedSlides = currentSlides.map(s => 
        s.page === page ? { ...s, url: result.url } : s
      );
      onGenerated(updatedSlides);
    } catch (error) {
      console.error(`重新生成第 ${page} 页失败:`, error);
      alert(`重新生成第 ${page} 页失败，请重试`);
    } finally {
      // 从正在生成的集合中移除
      setRegeneratingPages(prev => {
        const newSet = new Set(prev);
        newSet.delete(page);
        return newSet;
      });
    }
  };

  const handleExport = async (format: 'pptx' | 'pdf' | 'zip') => {
    if (slides.length === 0) return;
    setExporting(format);
    try {
      const response = await api.post('/ppt/export', { images: slides.map(s => s.url), format });
      const blob = await (await fetch(`http://localhost:8001${response.data.download_url}`)).blob();
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `PPT_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.${format}`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
    } catch { alert('导出失败'); } finally { setExporting(null); }
  };

  // 计算正在生成的页面数量
  const regeneratingCount = regeneratingPages.size;

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <div className="relative w-20 h-20 mb-4">
          <div className="absolute inset-0 border-4 border-violet-500/30 rounded-full" />
          <div className="absolute inset-0 border-4 border-violet-500 rounded-full border-t-transparent animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center"><span className="text-lg font-bold text-violet-400">{progress}%</span></div>
        </div>
        <h3 className="text-lg font-bold text-white mb-1">正在生成 PPT</h3>
        <p className="text-gray-400 text-sm">并行生成 {outline.slides.length} 页...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* 头部 */}
      <div className="flex-shrink-0 flex items-center justify-between mb-4">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white">
          <ChevronLeft size={20} /> 返回
        </button>
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-white">PPT 预览 ({slides.length}页)</h2>
          {/* 显示正在重新生成的数量 */}
          {regeneratingCount > 0 && (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-violet-500/20 text-violet-400 rounded-lg text-sm">
              <Loader2 size={14} className="animate-spin" />
              <span>正在重新生成 {regeneratingCount} 页</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handleExport('pptx')} disabled={!!exporting || slides.length === 0} className="flex items-center gap-1 px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-sm disabled:opacity-50">
            {exporting === 'pptx' ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} PPTX
          </button>
          <button onClick={() => handleExport('pdf')} disabled={!!exporting || slides.length === 0} className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm disabled:opacity-50">
            {exporting === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />} PDF
          </button>
          <button onClick={() => handleExport('zip')} disabled={!!exporting || slides.length === 0} className="flex items-center gap-1 px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm disabled:opacity-50">
            {exporting === 'zip' ? <Loader2 size={14} className="animate-spin" /> : <Package size={14} />} ZIP
          </button>
          <div className="w-px h-5 bg-white/10" />
          <button onClick={handleGenerate} className="flex items-center gap-1 px-3 py-1.5 bg-amber-500/20 text-amber-400 rounded-lg text-sm">
            <RotateCcw size={14} /> 全部重新生成
          </button>
          <button onClick={onReset} className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg text-sm">
            <FilePlus size={14} /> 新建PPT
          </button>
        </div>
      </div>

      {/* 主内容 - 固定高度 */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* 左侧缩略图 - 内部滚动 */}
        <div className="w-40 flex-shrink-0 bg-[#0d0d0d] rounded-xl p-2 overflow-y-auto">
          {slides.map((slide) => {
            const isRegenerating = regeneratingPages.has(slide.page);
            return (
              <div 
                key={slide.page} 
                onClick={() => setCurrentPage(slide.page)} 
                className={`group relative mb-2 rounded-lg overflow-hidden cursor-pointer ${currentPage === slide.page ? 'ring-2 ring-violet-500' : 'hover:ring-1 hover:ring-white/20'}`}
              >
                <img src={`http://localhost:8001${slide.url}`} alt={`第${slide.page}页`} className="w-full h-auto" />
                <div className="absolute bottom-1 right-1 bg-black/60 text-white text-xs px-1 py-0.5 rounded">{slide.page}</div>
                
                {/* 重新生成按钮 - hover 时显示 */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleRegenerateSlide(slide.page); }}
                  disabled={isRegenerating}
                  className="absolute top-1 right-1 p-1.5 bg-black/60 hover:bg-violet-500 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-all disabled:bg-violet-500 disabled:opacity-100"
                  title="重新生成此页"
                >
                  {isRegenerating ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <RefreshCw size={12} />
                  )}
                </button>
                
                {/* 正在重新生成遮罩 */}
                {isRegenerating && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <div className="flex flex-col items-center">
                      <Loader2 size={16} className="text-violet-400 animate-spin mb-1" />
                      <span className="text-white text-xs">生成中...</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 右侧大图 */}
        <div className="flex-1 bg-[#0d0d0d] rounded-xl p-4 flex flex-col min-h-0">
          {currentSlide ? (
            <>
              <div className="flex-1 flex items-center justify-center min-h-0 relative group">
                <img src={`http://localhost:8001${currentSlide.url}`} alt={`第${currentPage}页`} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
                
                {/* 操作按钮组 */}
                <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  {/* 编辑按钮 - 跳转到图解空间 */}
                  <button
                    onClick={() => {
                      // 使用相对路径，通过 vite 代理访问后端静态文件
                      const imageUrl = currentSlide.url;  // 已经是 /static/ppt/xxx.png 格式
                      window.open(`/studio?image=${encodeURIComponent(imageUrl)}&returnPage=${currentPage}&source=ppt`, '_blank');
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-emerald-500/80 hover:bg-emerald-500 rounded-lg text-white transition-all"
                    title="在图解空间中编辑，完成后自动回填"
                  >
                    <Edit3 size={14} />
                    <span className="text-sm">编辑</span>
                  </button>
                  
                  {/* 重新生成按钮 */}
                  <button
                    onClick={() => handleRegenerateSlide(currentPage)}
                    disabled={regeneratingPages.has(currentPage)}
                    className="flex items-center gap-2 px-3 py-2 bg-black/60 hover:bg-violet-500 rounded-lg text-white transition-all disabled:bg-violet-500 disabled:opacity-100"
                  >
                    {regeneratingPages.has(currentPage) ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span className="text-sm">生成中...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw size={14} />
                        <span className="text-sm">重新生成</span>
                      </>
                    )}
                  </button>
                </div>
                
                {/* 正在重新生成遮罩 */}
                {regeneratingPages.has(currentPage) && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                    <div className="flex flex-col items-center">
                      <Loader2 size={32} className="text-violet-400 animate-spin mb-2" />
                      <span className="text-white text-sm">正在重新生成第 {currentPage} 页...</span>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex-shrink-0 flex items-center justify-center gap-4 mt-3 pt-3 border-t border-white/5">
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30">
                  <ChevronLeft size={18} className="text-white" />
                </button>
                <span className="text-white text-sm">第 {currentPage} 页 / 共 {slides.length} 页</span>
                <button onClick={() => setCurrentPage(p => Math.min(slides.length, p + 1))} disabled={currentPage >= slides.length} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30">
                  <ChevronRight size={18} className="text-white" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">暂无预览</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PPTResultStep;
