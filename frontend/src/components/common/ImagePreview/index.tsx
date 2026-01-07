import { useState } from 'react';
import { X, Download, Eye } from 'lucide-react';

interface ImagePreviewProps {
  src: string;
  alt?: string;
  className?: string;
  showOverlay?: boolean;
  onDownload?: () => void;
}

// 图片预览弹窗
export const ImagePreviewModal = ({ 
  src, 
  onClose,
  onDownload 
}: { 
  src: string; 
  onClose: () => void;
  onDownload?: () => void;
}) => {
  const handleDownload = async () => {
    if (onDownload) {
      onDownload();
      return;
    }
    
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download failed:', error);
      window.open(src, '_blank');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      {/* 关闭按钮 */}
      <button 
        className="absolute top-4 right-4 p-2 text-white/60 hover:text-white transition-colors z-10"
        onClick={onClose}
      >
        <X size={28} />
      </button>
      
      {/* 图片 */}
      <img 
        src={src} 
        alt="Preview" 
        className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg"
        onClick={(e) => e.stopPropagation()}
      />
      
      {/* 底部下载按钮 */}
      <button 
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2.5 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors shadow-xl"
        onClick={(e) => { e.stopPropagation(); handleDownload(); }}
      >
        <Download size={18} />
        下载图片
      </button>
    </div>
  );
};

// 带预览功能的图片组件
export const PreviewableImage = ({ 
  src, 
  alt = 'Image',
  className = '',
  showOverlay = true,
}: ImagePreviewProps) => {
  const [showPreview, setShowPreview] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download failed:', error);
      window.open(src, '_blank');
    }
  };

  return (
    <>
      <div 
        className={`relative cursor-pointer group ${className}`}
        onClick={() => setShowPreview(true)}
      >
        <img 
          src={src} 
          alt={alt}
          className="w-full h-full object-cover"
        />
        {showOverlay && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <button 
              onClick={(e) => { e.stopPropagation(); setShowPreview(true); }}
              className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
              title="预览"
            >
              <Eye size={18} className="text-white" />
            </button>
            <button 
              onClick={handleDownload}
              className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
              title="下载"
            >
              <Download size={18} className="text-white" />
            </button>
          </div>
        )}
      </div>
      
      {showPreview && (
        <ImagePreviewModal 
          src={src} 
          onClose={() => setShowPreview(false)} 
        />
      )}
    </>
  );
};

export default PreviewableImage;
