import { useState, useEffect, useRef } from 'react';
import { Template } from '@/types';
import { Check, Loader2, Image, ArrowLeft, SlidersHorizontal, ChevronLeft, ChevronRight, Palette, Sparkles } from 'lucide-react';
import Button from '@/components/common/Button';
import { newsApi } from '@/services/api';

// 总览图风格配置（21种）
const OVERVIEW_STYLES = [
  { id: 'dashboard', name: '默认风格', desc: 'Dashboard卡片网格', icon: '📊' },
  { id: 'tech_media', name: '科技媒体封面风', desc: '36氪/Verge风格', icon: '📰' },
  { id: 'cyberpunk', name: '赛博未来风', desc: '霓虹灯+HUD界面', icon: '🌃' },
  { id: 'minimal', name: '极简信息设计风', desc: '瑞士设计风格', icon: '⬜' },
  { id: 'ai_dashboard', name: 'AI操作系统界面风', desc: 'JARVIS控制台', icon: '🤖' },
  { id: 'magazine', name: '杂志封面风', desc: 'WIRED/MIT TR', icon: '📕' },
  { id: 'infographic', name: '信息图表风', desc: '图标+模块分类', icon: '📈' },
  { id: 'finance', name: '深色金融终端风', desc: 'Bloomberg终端', icon: '💹' },
  { id: 'lab', name: '未来实验室风', desc: '科研/实验室', icon: '🔬' },
  { id: 'social', name: '社交媒体爆款风', desc: '高传播性', icon: '🔥' },
  { id: 'newspaper', name: '未来报纸头版', desc: '2035年AI报纸', icon: '📜' },
  // 新增 10 种创意风格
  { id: 'space', name: '太空宇宙风', desc: '星空背景、宇航员视角', icon: '🚀' },
  { id: 'retro', name: '复古像素风', desc: '8-bit像素、CRT效果', icon: '🕹️' },
  { id: 'hologram', name: '全息投影风', desc: '3D悬浮、半透明', icon: '🌐' },
  { id: 'ink', name: '水墨国风', desc: '水墨晕染、宣纸纹理', icon: '🎨' },
  { id: 'neon_pop', name: '霓虹波普风', desc: '高饱和撞色、涂鸦', icon: '🌈' },
  { id: 'blueprint', name: '工程蓝图风', desc: '蓝底白线、图纸感', icon: '📐' },
  { id: 'comic', name: '漫画分镜风', desc: '漫画格子、对话框', icon: '💬' },
  { id: 'quantum', name: '量子科幻风', desc: '粒子波动、概率云', icon: '⚛️' },
  { id: 'nature', name: '自然有机风', desc: '叶脉纹理、生态感', icon: '🌿' },
  { id: 'glass', name: '毛玻璃拟态风', desc: 'Glassmorphism', icon: '🪟' },
];

interface TemplateSelectStepProps {
  onSelect: (template: Template | null, textRatio: number, overviewStyle: string) => void;
  onPrev?: () => void;
  loading?: boolean;
  newsCount?: number;
}

const TemplateSelectStep = ({ 
  onSelect,
  onPrev,
  loading = false,
  newsCount = 0
}: TemplateSelectStepProps) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [textRatio, setTextRatio] = useState(30);
  const [overviewStyle, setOverviewStyle] = useState('dashboard');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const totalImages = newsCount > 0 ? 1 + newsCount : 0;
  const selectedOverviewStyle = OVERVIEW_STYLES.find(s => s.id === overviewStyle);

  const getStyleDescription = () => {
    if (textRatio <= 25) return { label: '极简图形', desc: '以图标、流程图为主' };
    if (textRatio <= 45) return { label: '图文均衡', desc: '图文各半' };
    return { label: '详细文字', desc: '完整摘要和要点' };
  };
  const styleInfo = getStyleDescription();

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

  const handleSelectTemplate = (template: Template) => {
    if (loading) return;
    setSelectedTemplate(selectedTemplate?.id === template.id ? null : template);
  };

  const handleGenerate = () => {
    onSelect(selectedTemplate, textRatio, overviewStyle);
  };

  const scrollLeft = () => scrollContainerRef.current?.scrollBy({ left: -200, behavior: 'smooth' });
  const scrollRight = () => scrollContainerRef.current?.scrollBy({ left: 200, behavior: 'smooth' });

  if (loadingTemplates) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-primary" />
        <span className="ml-3 text-text-secondary">加载模板中...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 顶部：标题 + 按钮 */}
      <div className="flex justify-between items-center pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          {onPrev && !loading && (
            <Button variant="ghost" onClick={onPrev} className="px-4 py-2">
              <ArrowLeft size={18} /> 上一步
            </Button>
          )}
          <h2 className="text-xl font-bold text-white">选择渲染风格</h2>
        </div>
        <Button onClick={handleGenerate} loading={loading} disabled={loading}
          className="px-6 py-2 rounded-xl">
          {loading ? `正在生成 ${totalImages} 张图片...` : `开始生成 ${totalImages} 张图片`}
        </Button>
      </div>

      {/* 总览图风格 */}
      <div className="glass-card rounded-xl p-4 border border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <Palette size={16} className="text-secondary" />
          <span className="text-sm font-medium text-white">总览图风格</span>
          <span className="text-xs text-red-400">*必选</span>
        </div>
        <div className="relative">
          <button onClick={scrollLeft}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-bg-dark/90 rounded-full flex items-center justify-center text-white/70 hover:text-white">
            <ChevronLeft size={16} />
          </button>
          <div ref={scrollContainerRef} className="flex gap-2 overflow-x-auto px-8 py-1 scrollbar-hide"
            style={{ scrollbarWidth: 'none' }}>
            {OVERVIEW_STYLES.map((style) => (
              <button key={style.id} onClick={() => !loading && setOverviewStyle(style.id)} disabled={loading}
                className={`flex-shrink-0 w-24 p-2 rounded-lg border-2 transition-all ${
                  overviewStyle === style.id ? 'border-secondary bg-secondary/10' : 'border-white/10 bg-white/5 hover:border-white/20'
                } ${loading ? 'opacity-50' : ''}`}>
                <div className="text-xl">{style.icon}</div>
                <div className="text-[10px] font-medium text-white truncate">{style.name}</div>
                {overviewStyle === style.id && <Check size={12} className="text-secondary mx-auto mt-1" />}
              </button>
            ))}
          </div>
          <button onClick={scrollRight}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-bg-dark/90 rounded-full flex items-center justify-center text-white/70 hover:text-white">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      
      {/* 详情图模板（可选） */}
      <div className="glass-card rounded-xl p-4 border border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <Image size={16} className="text-primary" />
          <span className="text-sm font-medium text-white">详情图模板</span>
          <span className="text-xs text-text-secondary">（可选，点击取消）</span>
        </div>
        <div className="grid grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2 max-h-[100px] overflow-y-auto">
          {templates.map((template) => (
            <div key={template.id} onClick={() => handleSelectTemplate(template)}
              className={`relative rounded-lg overflow-hidden cursor-pointer transition-all border ${
                selectedTemplate?.id === template.id ? 'border-primary ring-1 ring-primary scale-105' : 'border-border hover:border-primary/50'
              } ${loading ? 'pointer-events-none opacity-60' : ''}`}>
              <div className="aspect-[4/3] bg-slate-800">
                {template.thumbnail_url ? (
                  <img src={template.thumbnail_url} alt={template.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs">无</div>
                )}
                {selectedTemplate?.id === template.id && (
                  <div className="absolute top-0.5 right-0.5 bg-primary text-white p-0.5 rounded-full">
                    <Check size={8} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 当前配置 + 生成按钮 */}
      <div className="glass-card rounded-xl p-4 border border-primary/30">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-medium text-white">当前配置</span>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
          <div>
            <span className="text-text-secondary">总览图：</span>
            <span className="text-white ml-1">{selectedOverviewStyle?.icon} {selectedOverviewStyle?.name}</span>
          </div>
          <div>
            <span className="text-text-secondary">详情图：</span>
            <span className="text-white ml-1">
              {selectedTemplate ? `✓ ${selectedTemplate.name}` : '默认配色'}
            </span>
          </div>
          <div>
            <span className="text-text-secondary">生成数量：</span>
            <span className="text-white ml-1">{totalImages} 张</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-text-secondary">文字比例：</span>
            <span className="text-primary font-medium w-8">{textRatio}%</span>
            <input type="range" min="20" max="100" step="1" value={textRatio}
              onChange={(e) => !loading && setTextRatio(Number(e.target.value))}
              disabled={loading}
              className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary
                disabled:opacity-50" />
          </div>
        </div>
        
      </div>

    </div>
  );
};

export default TemplateSelectStep;
