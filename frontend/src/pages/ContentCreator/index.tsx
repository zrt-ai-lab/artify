import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/common/Button';
import { newsApi, contentApi } from '@/services/api';
import { Template } from '@/types';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Loader2, 
  Download,
  RefreshCw,
  X,
  Check,
  ChevronDown,
  Palette,
  Layout
} from 'lucide-react';

interface ContentCreatorProps {
  title: string;
  description: string;
  type: 'news-cover' | 'social-poster' | 'video-cover' | 'article-image';
  placeholder?: string;
}

const typeConfig = {
  'news-cover': {
    icon: '📰',
    promptPrefix: '生成新闻封面图',
    styles: [
      { id: 'tech', name: '科技蓝', prompt: '科技感蓝色风格，未来感设计，简洁大气', color: '#3B82F6' },
      { id: 'business', name: '商务灰', prompt: '商务灰色风格，专业稳重，简约设计', color: '#6B7280' },
      { id: 'hot', name: '热点红', prompt: '热点红色风格，醒目突出，吸引眼球', color: '#EF4444' },
      { id: 'fresh', name: '清新绿', prompt: '清新绿色风格，自然清爽，舒适配色', color: '#10B981' },
    ],
  },
  'social-poster': {
    icon: '📱',
    promptPrefix: '生成社交媒体海报',
    styles: [
      { id: 'xiaohongshu', name: '小红书', prompt: '小红书风格，粉色系，精致可爱，时尚潮流', color: '#FF2442' },
      { id: 'wechat', name: '微信公众号', prompt: '微信公众号风格，简洁大方，阅读友好', color: '#07C160' },
      { id: 'weibo', name: '微博热点', prompt: '微博热点风格，醒目夺眼，热门话题感', color: '#FF8200' },
      { id: 'douyin', name: '抖音封面', prompt: '抖音风格，竖版设计，年轻活力，动感十足', color: '#000000' },
    ],
  },
  'video-cover': {
    icon: '🎬',
    promptPrefix: '生成视频封面',
    styles: [
      { id: 'youtube', name: 'YouTube', prompt: 'YouTube风格，横版16:9，醒目标题，高点击率设计', color: '#FF0000' },
      { id: 'bilibili', name: 'B站', prompt: 'B站风格，动漫感，二次元元素，年轻化设计', color: '#00A1D6' },
      { id: 'short', name: '短视频', prompt: '短视频风格，竖版9:16，大字标题，冲击力强', color: '#FE2C55' },
      { id: 'tutorial', name: '教程', prompt: '教程封面风格，清晰专业，步骤感，信息明确', color: '#8B5CF6' },
    ],
  },
  'article-image': {
    icon: '✍️',
    promptPrefix: '生成文章配图',
    styles: [
      { id: 'tech-blog', name: '技术博客', prompt: '技术博客风格，代码元素，科技感，专业严谨', color: '#1E293B' },
      { id: 'lifestyle', name: '生活随笔', prompt: '生活随笔风格，温馨舒适，自然光线，文艺清新', color: '#F59E0B' },
      { id: 'business-analysis', name: '商业分析', prompt: '商业分析风格，图表数据，专业商务，简洁明了', color: '#0EA5E9' },
      { id: 'popular-science', name: '科普插画', prompt: '科普插画风格，趣味生动，简单易懂，色彩丰富', color: '#A855F7' },
    ],
  },
};

const ContentCreator = ({ title, description, type, placeholder }: ContentCreatorProps) => {
  const [inputText, setInputText] = useState('');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [selectedStyle, setSelectedStyle] = useState(typeConfig[type].styles[0]);
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showStyleDropdown, setShowStyleDropdown] = useState(false);
  
  const config = typeConfig[type];

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const data = await newsApi.getTemplates();
        setTemplates(data);
      } catch (error) {
        console.error('Failed to load templates:', error);
      } finally {
        setLoadingTemplates(false);
      }
    };
    loadTemplates();
  }, []);

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      alert('请输入内容');
      return;
    }
    
    setLoading(true);
    setGeneratedImages([]);
    
    try {
      const templateId = selectedTemplate?.id || undefined;
      let response;
      
      switch (type) {
        case 'news-cover':
          response = await contentApi.generateNewsCover(inputText, selectedStyle.id, templateId);
          break;
        case 'social-poster':
          response = await contentApi.generateSocialPoster(inputText, selectedStyle.id, templateId);
          break;
        case 'video-cover':
          response = await contentApi.generateVideoCover(inputText, selectedStyle.id, templateId);
          break;
        case 'article-image':
          response = await contentApi.generateArticleImage(inputText, selectedStyle.id, templateId);
          break;
        default:
          throw new Error('未知的生成类型');
      }
      
      if (response.images && response.images.length > 0) {
        const imageUrls = response.images.map((img: { url: string }) => `http://localhost:8001${img.url}`);
        setGeneratedImages(imageUrls);
      } else {
        alert('生成失败，请重试');
      }
    } catch (error) {
      console.error('Generate error:', error);
      alert('生成失败，请检查网络或重试');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${type}_${selectedStyle.id}_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  const handleSelectTemplate = (template: Template | null) => {
    setSelectedTemplate(template);
    setShowTemplateSelector(false);
  };

  return (
    <AppLayout>
      <div className="h-full flex flex-col">
        {/* 控制区域 - 顶部 */}
        <div className="glass-card rounded-b-3xl p-6 border-b border-border/50">
          {/* 标题行 */}
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">{config.icon}</span>
            <div>
              <h1 className="text-lg font-bold text-white">{title}</h1>
              <p className="text-text-secondary text-xs">{description}</p>
            </div>
          </div>

          {/* 输入和选项行 */}
          <div className="flex gap-3 items-start">
            {/* 内容输入 - 可拖拽调整大小 */}
            <div className="flex-1">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={placeholder || '输入标题或描述文字，AI 将为您生成精美图片...'}
                className="w-full min-h-[80px] px-4 py-3 bg-white/5 border border-border rounded-xl text-white placeholder-text-secondary resize focus:outline-none focus:border-primary transition-colors text-sm"
                style={{ resize: 'both' }}
              />
            </div>

            {/* 风格选择 - 下拉框 */}
            <div className="relative">
              <button
                onClick={() => setShowStyleDropdown(!showStyleDropdown)}
                className="px-4 py-3 bg-white/5 border border-border rounded-xl text-white flex items-center gap-2 hover:border-primary/50 transition-colors"
              >
                <Palette size={16} className="text-primary" />
                <span className="text-sm whitespace-nowrap">{selectedStyle.name}</span>
                <ChevronDown size={14} className={`transition-transform ${showStyleDropdown ? 'rotate-180' : ''}`} />
              </button>
              {showStyleDropdown && (
                <div className="absolute top-full mt-2 left-0 min-w-[140px] bg-[#1a1a2e] border border-border rounded-xl overflow-hidden shadow-xl z-20">
                  {config.styles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => { setSelectedStyle(style); setShowStyleDropdown(false); }}
                      className={`w-full px-4 py-3 text-left hover:bg-white/10 transition-colors flex items-center justify-between ${
                        selectedStyle.id === style.id ? 'text-primary bg-primary/10' : 'text-white'
                      }`}
                    >
                      <span className="text-sm">{style.name}</span>
                      {selectedStyle.id === style.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 参考模板按钮 */}
            <button
              onClick={() => setShowTemplateSelector(true)}
              className="px-4 py-3 bg-white/5 border border-border rounded-xl hover:border-primary/50 transition-colors flex items-center gap-2"
            >
              <Layout size={16} className="text-text-secondary" />
              <span className="text-sm whitespace-nowrap">
                {selectedTemplate ? selectedTemplate.name : '选择模板'}
              </span>
            </button>

            {/* 生成按钮 */}
            <Button
              onClick={handleGenerate}
              loading={loading}
              disabled={!inputText.trim() || loading}
              className="px-6 whitespace-nowrap"
            >
              {!loading && <Sparkles size={16} />}
              {loading ? '生成中...' : '生成图片'}
            </Button>
          </div>
        </div>

        {/* 预览区域 - 下方，占据大部分空间 */}
        <div className="flex-1 min-h-0 flex items-center justify-center p-6">
          {loading ? (
            <div className="text-center">
              <div className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 border-4 border-primary/30 rounded-full" />
                <div className="absolute inset-0 border-4 border-transparent border-t-primary rounded-full animate-spin" />
                <Sparkles size={32} className="absolute inset-0 m-auto text-primary" />
              </div>
              <p className="text-white text-xl mb-2">AI 正在生成 4 张图片...</p>
              <p className="text-text-secondary">风格：{selectedStyle.name}</p>
            </div>
          ) : generatedImages.length > 0 ? (
            <div className="w-full h-full flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <p className="text-text-secondary">
                  点击图片放大预览，选择满意的方案下载
                </p>
                <Button variant="ghost" onClick={() => setGeneratedImages([])}>
                  <RefreshCw size={14} /> 重新生成
                </Button>
              </div>
              {/* 2x2 宫格布局 - 放大显示 */}
              <div className="flex-1 grid grid-cols-2 gap-6 max-w-4xl mx-auto">
                {generatedImages.map((url, idx) => (
                  <div 
                    key={idx} 
                    className="relative group rounded-2xl overflow-hidden bg-slate-800 cursor-pointer aspect-square shadow-xl hover:shadow-2xl transition-shadow"
                    onClick={() => setPreviewImage(url)}
                  >
                    <img 
                      src={url} 
                      alt={`方案 ${idx + 1}`} 
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute top-4 left-4 px-4 py-2 bg-black/50 backdrop-blur rounded-full text-white font-medium">
                      方案 {idx + 1}
                    </div>
                    <div className="absolute bottom-6 left-6 right-6 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setPreviewImage(url); }}
                        className="flex-1 py-3 bg-white/20 backdrop-blur rounded-xl hover:bg-white/30 transition-colors text-white font-medium flex items-center justify-center gap-2"
                      >
                        <ImageIcon size={18} /> 预览
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDownload(url); }}
                        className="flex-1 py-3 bg-primary backdrop-blur rounded-xl hover:bg-primary/80 transition-colors text-white font-medium flex items-center justify-center gap-2"
                      >
                        <Download size={18} /> 下载
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center">
              {/* 使用汉字展示预览区域 */}
              <div className="grid grid-cols-2 gap-8 mb-8 max-w-xl mx-auto">
                {['方案一', '方案二', '方案三', '方案四'].map((label) => (
                  <div 
                    key={label} 
                    className="aspect-square bg-slate-800/30 rounded-2xl border-2 border-dashed border-slate-700/50 flex items-center justify-center"
                  >
                    <span className="text-2xl text-slate-600 font-bold">{label}</span>
                  </div>
                ))}
              </div>
              <p className="text-xl text-white mb-2">输入内容，生成 4 张预览图</p>
              <p className="text-text-secondary">选择风格后点击生成按钮</p>
            </div>
          )}
        </div>

      </div>

      {/* 模板选择弹窗 */}
      {showTemplateSelector && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setShowTemplateSelector(false)}
        >
          <div 
            className="bg-[#1a1a2e] border border-border rounded-2xl p-6 w-full max-w-3xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">选择参考模板</h2>
              <button onClick={() => setShowTemplateSelector(false)} className="text-text-secondary hover:text-white">
                <X size={24} />
              </button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <button
                onClick={() => handleSelectTemplate(null)}
                className={`p-4 rounded-xl border-2 transition-all ${
                  !selectedTemplate ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="aspect-video bg-slate-800 rounded-lg flex items-center justify-center mb-3">
                  <span className="text-text-secondary text-sm">不使用模板</span>
                </div>
                <p className="text-sm text-white text-center">直接生成</p>
              </button>
              
              {templates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    selectedTemplate?.id === template.id ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="aspect-video bg-slate-800 rounded-lg overflow-hidden mb-3">
                    {template.thumbnail_url ? (
                      <img src={template.thumbnail_url} alt={template.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon size={24} className="text-slate-600" />
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-white text-center truncate">{template.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 图片预览弹窗 */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative">
            <button 
              className="absolute -top-12 right-0 text-white hover:text-primary transition-colors flex items-center gap-2"
              onClick={() => setPreviewImage(null)}
            >
              <X size={24} />
              <span className="text-sm">关闭</span>
            </button>
            <img 
              src={previewImage} 
              alt="Preview" 
              className="max-w-[90vw] max-h-[85vh] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
              <Button 
                onClick={(e) => { e.stopPropagation(); handleDownload(previewImage); }}
                className="shadow-xl"
              >
                <Download size={16} /> 下载此图片
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export const NewsCover = () => (
  <ContentCreator title="新闻封面" description="生成吸引眼球的新闻封面" type="news-cover" placeholder="输入新闻标题或关键内容..." />
);

export const SocialPoster = () => (
  <ContentCreator title="社交海报" description="生成精美的社交媒体海报" type="social-poster" placeholder="输入海报主题或宣传文案..." />
);

export const VideoCover = () => (
  <ContentCreator title="视频封面" description="生成高点击率的视频封面" type="video-cover" placeholder="输入视频标题或主要内容..." />
);

export const ArticleImage = () => (
  <ContentCreator title="文章配图" description="生成专业的文章配图" type="article-image" placeholder="输入文章标题或需要配图的段落..." />
);

export default ContentCreator;
