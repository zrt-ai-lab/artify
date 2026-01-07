import { useState } from 'react';
import { Loader2, Minus, Plus, Sparkles } from 'lucide-react';
import api from '@/services/api';
import { PPTOutline } from './index';

interface PPTInputStepProps {
  content: string;
  setContent: (content: string) => void;
  pageCount: number;
  setPageCount: (count: number) => void;
  onParsed: (outline: PPTOutline) => void;
}

const PPTInputStep = ({ content, setContent, pageCount, setPageCount, onParsed }: PPTInputStepProps) => {
  const [loading, setLoading] = useState(false);

  const handleParse = async () => {
    if (!content.trim() || loading) return;
    setLoading(true);
    try {
      const response = await api.post('/ppt/parse', { content: content.trim(), page_count: pageCount });
      onParsed(response.data.outline);
    } catch { alert('解析失败，请重试'); } finally { setLoading(false); }
  };

  return (
    <div className="h-full flex flex-col">
      {/* 头部：标题 + 右上角按钮 */}
      <div className="flex-shrink-0 flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">输入 PPT 内容</h2>
          <p className="text-gray-400 text-sm">输入演示文稿内容，AI 将为您生成专业大纲</p>
        </div>
        <div className="flex items-center gap-4">
          {/* 页数设置 */}
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">页数：</span>
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
              <button onClick={() => setPageCount(Math.max(5, pageCount - 1))} disabled={pageCount <= 5} className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30">
                <Minus size={14} className="text-white" />
              </button>
              <span className="w-8 text-center text-white font-bold">{pageCount}</span>
              <button onClick={() => setPageCount(pageCount + 1)} className="p-1.5 rounded hover:bg-white/10">
                <Plus size={14} className="text-white" />
              </button>
            </div>
          </div>
          <button onClick={handleParse} disabled={!content.trim() || loading} className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50">
            {loading ? <><Loader2 size={16} className="animate-spin" /> 生成中...</> : <><Sparkles size={16} /> 生成大纲</>}
          </button>
        </div>
      </div>

      {/* 文本框 - 铺满剩余空间 */}
      <div className="flex-1 relative">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="请输入PPT的内容，AI将为您生成大纲..."
          className="absolute inset-0 w-full h-full p-4 bg-[#0d0d0d] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none"
        />
        <div className="absolute bottom-3 right-3 text-gray-500 text-sm pointer-events-none">{content.length} 字</div>
      </div>
    </div>
  );
};

export default PPTInputStep;
