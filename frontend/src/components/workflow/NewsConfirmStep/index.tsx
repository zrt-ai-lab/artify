import { useState } from 'react';
import { NewsItem } from '@/types';
import { Check, Edit2, Plus, Trash2, X, Save, ArrowLeft } from 'lucide-react';
import Button from '@/components/common/Button';
import Tag from '@/components/common/Tag';

interface NewsConfirmStepProps {
  newsList: NewsItem[];
  onUpdate: (newList: NewsItem[]) => void;
  onNext: () => void;
  onPrev?: () => void;
  loading?: boolean;
  buttonText?: string;
}

const NewsConfirmStep = ({ newsList, onUpdate, onNext, onPrev, loading, buttonText }: NewsConfirmStepProps) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<NewsItem>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNews, setNewNews] = useState<Partial<NewsItem>>({
    title: '',
    summary: '',
    detail_type: '行业动态',
    tags: [],
    key_points: [],
  });

  const deleteNews = (id: number) => {
    if (confirm('确定删除这条新闻吗？')) {
      onUpdate(newsList.filter(n => n.id !== id));
    }
  };

  const startEdit = (news: NewsItem) => {
    setEditingId(news.id);
    setEditForm({ ...news });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = () => {
    if (!editingId) return;
    onUpdate(newsList.map(n => 
      n.id === editingId ? { ...n, ...editForm } : n
    ));
    setEditingId(null);
    setEditForm({});
  };

  const addNews = () => {
    if (!newNews.title?.trim()) {
      alert('请输入新闻标题');
      return;
    }
    const maxId = Math.max(...newsList.map(n => n.id), 0);
    const newsItem: NewsItem = {
      id: maxId + 1,
      title: newNews.title || '',
      summary: newNews.summary || '',
      detail_type: newNews.detail_type || '行业动态',
      tags: newNews.tags || [],
      key_points: newNews.key_points || [],
      company: newNews.company || '',
    };
    onUpdate([...newsList, newsItem]);
    setShowAddForm(false);
    setNewNews({
      title: '',
      summary: '',
      detail_type: '行业动态',
      tags: [],
      key_points: [],
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 顶部：标题 + 按钮 */}
      <div className="flex justify-between items-center pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          {onPrev && (
            <Button variant="ghost" onClick={onPrev} className="px-4 py-2">
              <ArrowLeft size={18} /> 上一步
            </Button>
          )}
          <div>
            <h2 className="text-xl font-bold text-white">数据确认</h2>
            <p className="text-text-secondary text-xs">AI 已提取 {newsList.length} 条新闻</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="secondary" 
            className="px-4 py-2 text-sm"
            onClick={() => setShowAddForm(true)}
          >
            <Plus size={16} /> 手动添加
          </Button>
          <Button
            onClick={onNext}
            disabled={newsList.length === 0 || loading}
            loading={loading}
            className="px-6 py-2 rounded-xl"
          >
            {!loading && <Check size={16} />}
            {buttonText || `下一步：选择风格`}
          </Button>
        </div>
      </div>

      {/* 添加新闻表单 */}
      {showAddForm && (
        <div className="glass-card p-5 rounded-xl space-y-4 border border-primary/30">
          <div className="flex justify-between items-center">
            <h3 className="text-white font-bold">添加新闻</h3>
            <button onClick={() => setShowAddForm(false)} className="text-text-secondary hover:text-white">
              <X size={18} />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-text-secondary mb-1 block">标题 *</label>
              <input
                type="text"
                value={newNews.title || ''}
                onChange={(e) => setNewNews({ ...newNews, title: e.target.value })}
                className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                placeholder="输入新闻标题"
              />
            </div>
            <div>
              <label className="text-sm text-text-secondary mb-1 block">摘要</label>
              <textarea
                value={newNews.summary || ''}
                onChange={(e) => setNewNews({ ...newNews, summary: e.target.value })}
                className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary h-20 resize-none"
                placeholder="输入新闻摘要"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-text-secondary mb-1 block">类型</label>
                <select
                  value={newNews.detail_type || '行业动态'}
                  onChange={(e) => setNewNews({ ...newNews, detail_type: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                >
                  <option value="行业动态">行业动态</option>
                  <option value="产品发布">产品发布</option>
                  <option value="技术突破">技术突破</option>
                  <option value="融资消息">融资消息</option>
                  <option value="政策监管">政策监管</option>
                  <option value="市场分析">市场分析</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-text-secondary mb-1 block">公司/来源</label>
                <input
                  type="text"
                  value={newNews.company || ''}
                  onChange={(e) => setNewNews({ ...newNews, company: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                  placeholder="公司名称"
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowAddForm(false)}>取消</Button>
            <Button onClick={addNews}>
              <Plus size={16} /> 添加
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
        {newsList.map((news) => (
          <div key={news.id} className="group relative">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-300" />
            <div className="relative glass-card p-5 rounded-xl transition-transform duration-300 group-hover:-translate-y-1">
              {editingId === news.id ? (
                // 编辑模式
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-text-secondary mb-1 block">标题</label>
                    <input
                      type="text"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-text-secondary mb-1 block">摘要</label>
                    <textarea
                      value={editForm.summary || ''}
                      onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                      className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary h-20 resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-text-secondary mb-1 block">类型</label>
                      <select
                        value={editForm.detail_type || ''}
                        onChange={(e) => setEditForm({ ...editForm, detail_type: e.target.value })}
                        className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                      >
                        <option value="行业动态">行业动态</option>
                        <option value="产品发布">产品发布</option>
                        <option value="技术突破">技术突破</option>
                        <option value="融资消息">融资消息</option>
                        <option value="政策监管">政策监管</option>
                        <option value="市场分析">市场分析</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-text-secondary mb-1 block">公司/来源</label>
                      <input
                        type="text"
                        value={editForm.company || ''}
                        onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                        className="w-full px-3 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={cancelEdit}>
                      <X size={16} /> 取消
                    </Button>
                    <Button onClick={saveEdit}>
                      <Save size={16} /> 保存
                    </Button>
                  </div>
                </div>
              ) : (
                // 显示模式
                <div className="flex gap-5 items-start">
                  <div className="mt-1">
                    <div className="w-6 h-6 rounded-md border border-primary/50 flex items-center justify-center bg-primary/10">
                      <Check size={14} className="text-accent" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-primary/10 text-accent border border-primary/20 uppercase tracking-wider">
                        {news.detail_type}
                      </span>
                      <h3 className="font-bold text-lg text-white leading-snug group-hover:text-accent transition-colors">
                        {news.title}
                      </h3>
                    </div>
                    <p className="text-text-secondary text-sm mt-2 leading-relaxed line-clamp-2">
                      {news.summary}
                    </p>
                    {news.company && (
                      <p className="text-xs text-text-secondary mt-1">来源：{news.company}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-4">
                      {news.tags.map((tag: string) => (
                        <Tag key={tag} variant="default">#{tag}</Tag>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => startEdit(news)}
                      className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-text-secondary hover:text-white transition-all"
                      title="编辑"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => deleteNews(news.id)}
                      className="p-2 bg-error/5 hover:bg-error/20 rounded-lg text-error hover:text-red-300 transition-all"
                      title="删除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default NewsConfirmStep;
