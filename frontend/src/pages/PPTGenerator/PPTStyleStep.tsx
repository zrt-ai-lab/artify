import { useState, useEffect } from 'react';
import { ChevronLeft, Check, Sparkles, ChevronDown, ChevronRight } from 'lucide-react';
import api, { newsApi } from '@/services/api';
import { PPTStyleInfo, StyleSelection } from './index';

interface PPTStyleStepProps {
  styleSelection: StyleSelection;
  extraRequirements: string;
  onSelect: (selection: StyleSelection, extra: string) => void;
  onBack: () => void;
}

interface Template { id: string; name: string; thumbnail_url: string; }
interface StyleCategory { name: string; styles: PPTStyleInfo[]; }

const styleColors: Record<string, string> = {
  business_blue: 'from-blue-900 to-blue-700', work_report: 'from-slate-700 to-blue-800', annual_summary: 'from-indigo-900 to-purple-800',
  tech_dark: 'from-gray-900 to-purple-900', ai_future: 'from-blue-900 to-violet-900', data_analysis: 'from-gray-900 to-teal-900',
  education: 'from-cyan-500 to-teal-400', academic: 'from-gray-100 to-white', marketing: 'from-red-600 to-orange-500',
  creative_color: 'from-pink-500 to-yellow-500', minimalist: 'from-gray-100 to-white', gradient: 'from-purple-500 via-pink-500 to-orange-400',
  elegant_gold: 'from-gray-900 to-yellow-900', luxury_black: 'from-black to-gray-900',
};

const categoryIcons: Record<string, string> = { '商务办公': '💼', '科技互联网': '🚀', '教育学术': '📚', '营销展示': '📣', '创意设计': '🎨', '行业专用': '🏢', '高端大气': '✨' };

const PPTStyleStep = ({ styleSelection, extraRequirements, onSelect, onBack }: PPTStyleStepProps) => {
  const [activeTab, setActiveTab] = useState<'builtin' | 'template'>(styleSelection.type);
  const [categories, setCategories] = useState<StyleCategory[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [currentSelection, setCurrentSelection] = useState<StyleSelection>(styleSelection);
  const [extra, setExtra] = useState(extraRequirements);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  useEffect(() => { loadStyles(); loadTemplates(); }, []);

  const loadStyles = async () => {
    try {
      const response = await api.get('/ppt/styles');
      const cats = response.data.categories?.length > 0 ? response.data.categories : [{ name: '全部', styles: response.data.styles || [] }];
      setCategories(cats);
      setExpandedCategories(new Set(cats.map((c: StyleCategory) => c.name)));
    } catch { setCategories([{ name: '默认', styles: [{ id: 'business_blue', name: '商务蓝', description: '专业稳重' }] }]); }
  };

  const loadTemplates = async () => {
    try { setTemplates((await newsApi.getTemplates()).map((t: any) => ({ id: t.id, name: t.name, thumbnail_url: t.thumbnail_url }))); } catch { setTemplates([]); }
  };

  const toggleCategory = (name: string) => {
    const e = new Set(expandedCategories);
    e.has(name) ? e.delete(name) : e.add(name);
    setExpandedCategories(e);
  };

  return (
    <div className="h-full flex flex-col">
      {/* 头部 */}
      <div className="flex-shrink-0 flex items-center justify-between mb-4">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white">
          <ChevronLeft size={20} /> 返回
        </button>
        <h2 className="text-xl font-bold text-white">选择 PPT 风格</h2>
        <button onClick={() => onSelect(currentSelection, extra)} disabled={!currentSelection.styleId} className="flex items-center gap-2 px-5 py-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium disabled:opacity-50">
          <Sparkles size={16} /> 开始生成
        </button>
      </div>

      {/* Tab */}
      <div className="flex-shrink-0 flex justify-center mb-4">
        <div className="inline-flex bg-white/5 rounded-lg p-1">
          <button onClick={() => setActiveTab('builtin')} className={`px-5 py-1.5 rounded text-sm font-medium ${activeTab === 'builtin' ? 'bg-violet-500 text-white' : 'text-gray-400'}`}>
            内置风格 ({categories.reduce((s, c) => s + c.styles.length, 0)})
          </button>
          <button onClick={() => setActiveTab('template')} className={`px-5 py-1.5 rounded text-sm font-medium ${activeTab === 'template' ? 'bg-violet-500 text-white' : 'text-gray-400'}`}>
            模板素材 ({templates.length})
          </button>
        </div>
      </div>

      {/* 主内容 - 内部滚动 */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeTab === 'builtin' && (
          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.name} className="bg-[#1a1a1a] rounded-xl overflow-hidden">
                <button onClick={() => toggleCategory(cat.name)} className="w-full flex items-center justify-between p-3 hover:bg-white/5">
                  <div className="flex items-center gap-2">
                    <span>{categoryIcons[cat.name] || '📁'}</span>
                    <span className="text-white font-medium text-sm">{cat.name}</span>
                    <span className="text-xs text-gray-500 bg-white/10 px-2 py-0.5 rounded-full">{cat.styles.length}</span>
                  </div>
                  {expandedCategories.has(cat.name) ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                </button>
                {expandedCategories.has(cat.name) && (
                  <div className="grid grid-cols-5 gap-2 p-3 pt-0">
                    {cat.styles.map((style) => {
                      const isSelected = currentSelection.type === 'builtin' && currentSelection.styleId === style.id;
                      return (
                        <div key={style.id} onClick={() => setCurrentSelection({ type: 'builtin', styleId: style.id })} className={`cursor-pointer rounded-lg overflow-hidden ${isSelected ? 'ring-2 ring-violet-500' : 'hover:ring-1 hover:ring-white/20'}`}>
                          <div className={`h-14 bg-gradient-to-br ${styleColors[style.id] || 'from-gray-700 to-gray-900'} p-2`}>
                            <div className="w-full h-0.5 rounded bg-white/30" />
                          </div>
                          <div className="p-2 bg-black/50 flex items-center justify-between">
                            <div className="min-w-0">
                              <h3 className="text-xs text-white font-medium truncate">{style.name}</h3>
                              <p className="text-[10px] text-gray-400 truncate">{style.description}</p>
                            </div>
                            {isSelected && <div className="w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center flex-shrink-0"><Check size={10} className="text-white" /></div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'template' && (
          templates.length === 0 ? (
            <div className="text-center py-12 text-gray-500">暂无模板</div>
          ) : (
            <div className="grid grid-cols-5 gap-3">
              {templates.map((t) => {
                const isSelected = currentSelection.type === 'template' && currentSelection.styleId === t.id;
                return (
                  <div key={t.id} onClick={() => setCurrentSelection({ type: 'template', styleId: t.id, templateUrl: t.thumbnail_url, templateName: t.name })} className={`cursor-pointer rounded-lg overflow-hidden bg-[#1a1a1a] ${isSelected ? 'ring-2 ring-violet-500' : 'hover:ring-1 hover:ring-white/20'}`}>
                    <div className="aspect-video bg-black/50">
                      <img src={t.thumbnail_url} alt={t.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 flex items-center justify-between">
                      <h3 className="text-xs text-white truncate">{t.name}</h3>
                      {isSelected && <Check size={12} className="text-violet-500 flex-shrink-0" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* 额外要求 */}
      <div className="flex-shrink-0 mt-4 bg-[#1a1a1a] rounded-xl p-3">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={14} className="text-violet-400" />
          <span className="text-white font-medium text-sm">额外要求</span>
        </div>
        <textarea value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="输入额外的生成要求..." className="w-full h-14 p-2 bg-black/30 border border-white/10 rounded-lg text-white text-sm resize-none" />
      </div>
    </div>
  );
};

export default PPTStyleStep;
