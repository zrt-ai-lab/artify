import { useState } from 'react';
import { ChevronLeft, Plus, Trash2, Sparkles, ChevronRight } from 'lucide-react';
import { PPTOutline, SlideContent } from './index';

interface PPTOutlineStepProps {
  outline: PPTOutline;
  onConfirm: (outline: PPTOutline) => void;
  onBack: () => void;
}

const slideTypes = [
  { value: 'cover', label: '封面' },
  { value: 'toc', label: '目录' },
  { value: 'section', label: '章节过渡' },
  { value: 'content', label: '内容' },
  { value: 'image', label: '图片' },
  { value: 'quote', label: '引用' },
  { value: 'ending', label: '结尾' },
];

const PPTOutlineStep = ({ outline, onConfirm, onBack }: PPTOutlineStepProps) => {
  const [editedOutline, setEditedOutline] = useState<PPTOutline>(outline);
  const [selectedPage, setSelectedPage] = useState(1);

  const currentSlide = editedOutline.slides.find(s => s.page === selectedPage);

  const updateSlide = (page: number, updates: Partial<SlideContent>) => {
    setEditedOutline(prev => ({
      ...prev,
      slides: prev.slides.map(s => s.page === page ? { ...s, ...updates } : s),
    }));
  };

  const addSlide = () => {
    const newPage = editedOutline.slides.length + 1;
    setEditedOutline(prev => ({
      ...prev,
      slides: [...prev.slides, { page: newPage, type: 'content', title: `第${newPage}页`, points: ['要点1'] }],
    }));
    setSelectedPage(newPage);
  };

  const deleteSlide = (page: number) => {
    if (editedOutline.slides.length <= 5) return alert('至少保留5页');
    setEditedOutline(prev => ({
      ...prev,
      slides: prev.slides.filter(s => s.page !== page).map((s, idx) => ({ ...s, page: idx + 1 })),
    }));
    if (selectedPage >= page) setSelectedPage(Math.max(1, selectedPage - 1));
  };

  return (
    <div className="h-full flex flex-col">
      {/* 头部 */}
      <div className="flex-shrink-0 flex items-center justify-between mb-4">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white">
          <ChevronLeft size={20} /> 返回
        </button>
        <h2 className="text-xl font-bold text-white">编辑大纲 ({editedOutline.slides.length}页)</h2>
        <div className="flex items-center gap-2">
          <button onClick={addSlide} disabled={editedOutline.slides.length >= 20} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 text-gray-300 rounded-lg hover:bg-white/10 text-sm">
            <Plus size={14} /> 添加页
          </button>
          <button onClick={() => onConfirm(editedOutline)} className="flex items-center gap-2 px-5 py-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium">
            <ChevronRight size={16} /> 下一步
          </button>
        </div>
      </div>

      {/* 主内容 - 固定高度 */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* 左侧缩略图 - 内部滚动 */}
        <div className="w-52 flex-shrink-0 bg-[#0d0d0d] rounded-xl p-3 overflow-y-auto">
          {editedOutline.slides.map((slide) => (
            <div key={slide.page} onClick={() => setSelectedPage(slide.page)}
              className={`group relative p-3 mb-2 rounded-lg cursor-pointer transition-all ${selectedPage === slide.page ? 'bg-violet-500/20 ring-2 ring-violet-500' : 'bg-white/5 hover:bg-white/10'}`}>
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded flex items-center justify-center text-sm font-bold ${selectedPage === slide.page ? 'bg-violet-500 text-white' : 'bg-white/10 text-gray-400'}`}>
                  {slide.page}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white truncate">{slide.title}</div>
                  <div className="text-xs text-gray-500">{slideTypes.find(t => t.value === slide.type)?.label}</div>
                </div>
              </div>
              {editedOutline.slides.length > 5 && (
                <button onClick={(e) => { e.stopPropagation(); deleteSlide(slide.page); }} className="absolute top-1 right-1 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20">
                  <Trash2 size={12} className="text-red-400" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 右侧编辑 - 内部滚动 */}
        <div className="flex-1 bg-[#0d0d0d] rounded-xl p-5 overflow-y-auto">
          {currentSlide && (
            <div className="space-y-4">
              {/* 提示词预览 - 放到最顶部突出显示 */}
              {currentSlide.prompt_preview && (
                <div className="p-4 bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/30 rounded-xl">
                  <div className="flex items-center gap-2 text-violet-400 text-sm font-medium mb-3">
                    <Sparkles size={16} />
                    <span>AI 设计建议</span>
                  </div>
                  <pre className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">{currentSlide.prompt_preview}</pre>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">页面类型</label>
                  <select value={currentSlide.type} onChange={(e) => updateSlide(selectedPage, { type: e.target.value as SlideContent['type'] })} className="w-full p-2 bg-white/5 border border-white/10 rounded-lg text-white">
                    {slideTypes.map(type => <option key={type.value} value={type.value} className="bg-[#1a1a1a]">{type.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">标题</label>
                  <input type="text" value={currentSlide.title} onChange={(e) => updateSlide(selectedPage, { title: e.target.value })} className="w-full p-2 bg-white/5 border border-white/10 rounded-lg text-white" />
                </div>
              </div>

              {(currentSlide.type === 'cover' || currentSlide.type === 'ending') && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">副标题</label>
                  <input type="text" value={currentSlide.subtitle || ''} onChange={(e) => updateSlide(selectedPage, { subtitle: e.target.value })} className="w-full p-2 bg-white/5 border border-white/10 rounded-lg text-white" />
                </div>
              )}

              {currentSlide.type === 'content' && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">要点</label>
                  {(currentSlide.points || []).map((point, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <span className="text-gray-500 pt-2">•</span>
                      <input type="text" value={point} onChange={(e) => { const p = [...(currentSlide.points || [])]; p[idx] = e.target.value; updateSlide(selectedPage, { points: p }); }} className="flex-1 p-2 bg-white/5 border border-white/10 rounded-lg text-white" />
                      <button onClick={() => updateSlide(selectedPage, { points: (currentSlide.points || []).filter((_, i) => i !== idx) })} className="p-2 hover:bg-red-500/20 rounded-lg"><Trash2 size={14} className="text-red-400" /></button>
                    </div>
                  ))}
                  <button onClick={() => updateSlide(selectedPage, { points: [...(currentSlide.points || []), '新要点'] })} className="text-sm text-violet-400 hover:text-violet-300">+ 添加要点</button>
                </div>
              )}

              {currentSlide.type === 'toc' && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">目录项</label>
                  {(currentSlide.items || []).map((item, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <span className="text-gray-500 pt-2">{idx + 1}.</span>
                      <input type="text" value={item} onChange={(e) => { const items = [...(currentSlide.items || [])]; items[idx] = e.target.value; updateSlide(selectedPage, { items }); }} className="flex-1 p-2 bg-white/5 border border-white/10 rounded-lg text-white" />
                      <button onClick={() => updateSlide(selectedPage, { items: (currentSlide.items || []).filter((_, i) => i !== idx) })} className="p-2 hover:bg-red-500/20 rounded-lg"><Trash2 size={14} className="text-red-400" /></button>
                    </div>
                  ))}
                  <button onClick={() => updateSlide(selectedPage, { items: [...(currentSlide.items || []), '新章节'] })} className="text-sm text-violet-400 hover:text-violet-300">+ 添加章节</button>
                </div>
              )}

              {/* 备注区域 - 所有页面类型都显示 */}
              <div>
                <label className="block text-sm text-gray-400 mb-1">演讲备注</label>
                <textarea 
                  value={currentSlide.notes || ''} 
                  onChange={(e) => updateSlide(selectedPage, { notes: e.target.value })} 
                  placeholder="添加演讲备注、讲解要点、补充说明..."
                  className="w-full h-24 p-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 resize-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PPTOutlineStep;
