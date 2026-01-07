import { GeneratedImage } from '@/types';
import { Download, RefreshCw, Package, Loader2, Home, Eye } from 'lucide-react';
import Button from '@/components/common/Button';
import { ImagePreviewModal } from '@/components/common/ImagePreview';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import JSZip from 'jszip';

interface GenerateResultStepProps {
  images: GeneratedImage[];
  onReset: () => void;
  onRegenerate?: () => void;
  onDirectRegenerate?: () => void;
  onRegenerateSingle?: (type: 'overview' | 'detail', index: number) => Promise<void>;
}

const GenerateResultStep = ({ images, onReset, onRegenerate, onDirectRegenerate, onRegenerateSingle }: GenerateResultStepProps) => {
  const [downloading, setDownloading] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [regeneratingSet, setRegeneratingSet] = useState<Set<string>>(new Set());
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const isRegenerating = (key: string) => regeneratingSet.has(key);
  const startRegenerating = (key: string) => setRegeneratingSet(prev => new Set(prev).add(key));
  const stopRegenerating = (key: string) => setRegeneratingSet(prev => { const next = new Set(prev); next.delete(key); return next; });
  
  const overviewImage = images.find(img => img.type === 'overview');
  const detailImages = images.filter(img => img.type === 'detail');

  // 下载单张图片
  const downloadImage = async (url: string, filename: string) => {
    setDownloading(true);
    try {
      const response = await fetch(`http://localhost:8001${url}`);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download failed:', error);
      alert('下载失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  // 打包下载所有图片为 ZIP
  const downloadAllImages = async () => {
    setDownloadingAll(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('AI新闻图片');
      
      // 并行下载所有图片
      const downloadPromises = images.map(async (img, i) => {
        const filename = img.type === 'overview' 
          ? 'overview_总览图.png' 
          : `detail_${i}_详情图.png`;
        
        const response = await fetch(`http://localhost:8001${img.url}`);
        const blob = await response.blob();
        return { filename, blob };
      });
      
      const results = await Promise.all(downloadPromises);
      
      // 将所有图片添加到 ZIP
      results.forEach(({ filename, blob }) => {
        folder?.file(filename, blob);
      });
      
      // 生成 ZIP 文件并下载
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipUrl = window.URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = zipUrl;
      link.download = `AI新闻图片_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(zipUrl);
      
    } catch (error) {
      console.error('Download all failed:', error);
      alert('批量下载失败，请重试');
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <div className="space-y-10 animate-in zoom-in-95 duration-700">
      {/* 图片预览模态框 - 使用 Portal 渲染到 body */}
      {previewImage && createPortal(
        <ImagePreviewModal 
          src={previewImage} 
          onClose={() => setPreviewImage(null)} 
        />,
        document.body
      )}

      {/* 顶部：标题 + 按钮 */}
      <div className="flex justify-between items-center pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onReset} className="px-4 py-2">
            <Home size={18} /> 返回首页
          </Button>
          <div>
            <h2 className="text-xl font-bold text-white">生成完成！</h2>
            <p className="text-text-secondary text-xs">共 {images.length} 张图片已渲染</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {onRegenerate && (
            <Button variant="ghost" onClick={onRegenerate} className="px-4 py-2 text-sm">
              <RefreshCw size={16} /> 重新选模板
            </Button>
          )}
          {onDirectRegenerate && (
            <Button variant="secondary" onClick={onDirectRegenerate} className="px-4 py-2 text-sm">
              <RefreshCw size={16} /> 重新生成
            </Button>
          )}
          <Button
            onClick={downloadAllImages}
            disabled={downloadingAll}
            className="px-6 py-2 rounded-xl"
          >
            {downloadingAll ? (
              <>
                <Loader2 size={16} className="animate-spin" /> 下载中...
              </>
            ) : (
              <>
                <Package size={16} /> 下载全部 ({images.length}张)
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-12">
        {/* 总览图 */}
        {overviewImage && (
          <section className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
              <h3 className="text-sm font-black text-text-secondary uppercase tracking-[0.3em]">News Overview</h3>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
            </div>
            
            <div className="group relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000" />
              <div className="relative border border-white/10 rounded-2xl overflow-hidden shadow-2xl bg-bg-dark">
                <img 
                  src={`http://localhost:8001${overviewImage.url}`} 
                  alt="Overview" 
                  className="w-full h-auto transition-transform duration-700 group-hover:scale-[1.01]"
                />
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                  {/* 预览按钮 */}
                  <button 
                    onClick={() => setPreviewImage(`http://localhost:8001${overviewImage.url}`)}
                    className="p-3 bg-white/20 backdrop-blur-sm text-white rounded-full shadow-xl hover:bg-white/30 transition-colors"
                    title="预览大图"
                  >
                    <Eye size={20} />
                  </button>
                  {/* 重新生成按钮 */}
                  {onRegenerateSingle && (
                    <button 
                      onClick={async () => {
                        startRegenerating('overview');
                        await onRegenerateSingle('overview', 0);
                        stopRegenerating('overview');
                      }}
                      disabled={isRegenerating('overview')}
                      className="p-3 bg-secondary text-white rounded-full shadow-xl hover:bg-secondary/90 transition-colors disabled:opacity-50"
                      title="重新生成总览图"
                    >
                      {isRegenerating('overview') ? <Loader2 size={20} className="animate-spin" /> : <RefreshCw size={20} />}
                    </button>
                  )}
                  {/* 下载按钮 */}
                  <button 
                    onClick={() => downloadImage(overviewImage.url, 'news_overview.png')}
                    disabled={downloading}
                    className="p-3 bg-primary text-white rounded-full shadow-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
                    title="下载图片"
                  >
                    {downloading ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 详情图 */}
        {detailImages.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
              <h3 className="text-sm font-black text-text-secondary uppercase tracking-[0.3em]">Detail Cards ({detailImages.length}张)</h3>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {detailImages.map((img, idx) => (
                <div key={idx} className="group relative">
                  <div className="absolute -inset-0.5 bg-white/5 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
                  <div className="relative border border-white/10 rounded-2xl overflow-hidden bg-bg-dark shadow-xl">
                    <img 
                      src={`http://localhost:8001${img.url}`} 
                      alt={`Detail ${idx + 1}`} 
                      className="w-full h-auto transition-transform duration-700 group-hover:scale-[1.01]"
                    />
                    {/* 右上角按钮组 - 与总览图样式一致 */}
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      {/* 预览按钮 */}
                      <button 
                        onClick={() => setPreviewImage(`http://localhost:8001${img.url}`)}
                        className="p-3 bg-white/20 backdrop-blur-sm text-white rounded-full shadow-xl hover:bg-white/30 transition-colors"
                        title="预览大图"
                      >
                        <Eye size={20} />
                      </button>
                      {/* 重新生成按钮 */}
                      {onRegenerateSingle && (
                        <button 
                          onClick={async () => {
                            startRegenerating(`detail-${idx}`);
                            await onRegenerateSingle('detail', idx);
                            stopRegenerating(`detail-${idx}`);
                          }}
                          disabled={isRegenerating(`detail-${idx}`)}
                          className="p-3 bg-secondary text-white rounded-full shadow-xl hover:bg-secondary/90 transition-colors disabled:opacity-50"
                          title="重新生成"
                        >
                          {isRegenerating(`detail-${idx}`) ? <Loader2 size={20} className="animate-spin" /> : <RefreshCw size={20} />}
                        </button>
                      )}
                      {/* 下载按钮 */}
                      <button 
                        onClick={() => downloadImage(img.url, `news_detail_${idx + 1}.png`)}
                        disabled={downloading}
                        className="p-3 bg-primary text-white rounded-full shadow-xl hover:bg-primary/90 transition-colors disabled:opacity-50"
                        title="下载图片"
                      >
                        {downloading ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

    </div>
  );
};

export default GenerateResultStep;
