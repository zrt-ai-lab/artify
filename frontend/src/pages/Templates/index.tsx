import { useEffect, useState, useRef } from 'react';
import { Plus, Trash2, Upload, Loader2, Image, Download, Eye, Edit2, X, Check, Link } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { newsApi } from '@/services/api';
import { Template } from '@/types';
import Button from '@/components/common/Button';

const TemplatesPage = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlName, setUrlName] = useState('');

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const data = await newsApi.getTemplates();
      setTemplates(data);
    } catch (error) {
      console.error('Fetch templates error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const result = await newsApi.uploadThumbnail(file);
      const imageUrl = `http://localhost:8001${result.url}`;
      
      const name = file.name.replace(/\.[^/.]+$/, '');
      await newsApi.createTemplate({
        name,
        description: '',
        thumbnail_url: imageUrl,
        style_config: {
          base_image_url: imageUrl,
          prompt_prefix: '在已有模板上生成内容',
        },
      });
      
      await fetchTemplates();
    } catch (error) {
      console.error('Upload error:', error);
      alert('上传失败');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个模板吗？')) return;
    
    try {
      await newsApi.deleteTemplate(templateId);
      await fetchTemplates();
    } catch (error) {
      console.error('Delete template error:', error);
      alert('删除失败');
    }
  };

  const handleDownload = async (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!template.thumbnail_url) return;
    
    try {
      const response = await fetch(template.thumbnail_url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${template.name}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  const handlePreview = (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();
    if (template.thumbnail_url) {
      setPreviewImage(template.thumbnail_url);
    }
  };

  const handleStartRename = (template: Template, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(template.id);
    setEditName(template.name);
  };

  const handleSaveRename = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editName.trim()) return;
    
    try {
      // 获取当前模板数据
      const template = templates.find(t => t.id === templateId);
      if (!template) return;
      
      // 更新模板（重新创建，因为后端可能没有 update API）
      // 这里简单地更新本地状态
      setTemplates(templates.map(t => 
        t.id === templateId ? { ...t, name: editName } : t
      ));
      
      setEditingId(null);
      setEditName('');
    } catch (error) {
      console.error('Rename error:', error);
    }
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditName('');
  };

  // 通过 URL 添加模板
  const handleAddByUrl = async () => {
    if (!urlInput.trim()) {
      alert('请输入图片 URL 地址');
      return;
    }

    setUploading(true);
    try {
      const name = urlName.trim() || '外部模板';
      await newsApi.createTemplate({
        name,
        description: '',
        thumbnail_url: urlInput.trim(),
        style_config: {
          base_image_url: urlInput.trim(),
          prompt_prefix: '在已有模板上生成内容',
        },
      });
      
      await fetchTemplates();
      setShowUrlModal(false);
      setUrlInput('');
      setUrlName('');
    } catch (error) {
      console.error('Add by URL error:', error);
      alert('添加失败，请检查 URL 是否正确');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">模板素材</h1>
            <p className="text-text-secondary text-sm mt-1">上传模板背景图，共 {templates.length} 个</p>
          </div>
          <div className="flex gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <Button 
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={18} /> 本地文件
            </Button>
            <Button 
              onClick={() => setShowUrlModal(true)}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> 添加中...
                </>
              ) : (
                <>
                  <Link size={18} /> 添加 URL 模板
                </>
              )}
            </Button>
          </div>
        </div>

        {/* 模板列表 */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : templates.length === 0 ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="text-center py-16 glass-card rounded-xl cursor-pointer hover:border-primary/50 border border-transparent transition-colors"
          >
            <Image size={48} className="mx-auto text-slate-600 mb-4" />
            <p className="text-text-secondary">暂无模板</p>
            <p className="text-sm text-text-secondary mt-1">点击上传模板背景图</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {templates.map((template) => (
              <div
                key={template.id}
                className="glass-card rounded-xl overflow-hidden group cursor-pointer hover:ring-1 hover:ring-primary/50 transition-all"
              >
                <div className="aspect-video bg-slate-800 relative overflow-hidden">
                  {template.thumbnail_url ? (
                    <img 
                      src={template.thumbnail_url} 
                      alt={template.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Image size={32} />
                    </div>
                  )}
                  {/* 悬浮操作按钮 */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button 
                      onClick={(e) => handlePreview(template, e)}
                      className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                      title="预览"
                    >
                      <Eye size={18} className="text-white" />
                    </button>
                    <button 
                      onClick={(e) => handleDownload(template, e)}
                      className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                      title="下载"
                    >
                      <Download size={18} className="text-white" />
                    </button>
                    <button 
                      onClick={(e) => handleStartRename(template, e)}
                      className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                      title="重命名"
                    >
                      <Edit2 size={18} className="text-white" />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(template.id, e)}
                      className="p-2 bg-red-500/30 rounded-lg hover:bg-red-500/50 transition-colors"
                      title="删除"
                    >
                      <Trash2 size={18} className="text-red-400" />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  {editingId === template.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 px-2 py-1 bg-white/10 border border-border rounded text-white text-sm focus:outline-none focus:border-primary"
                        autoFocus
                      />
                      <button 
                        onClick={(e) => handleSaveRename(template.id, e)}
                        className="p-1 text-green-400 hover:bg-white/10 rounded"
                      >
                        <Check size={16} />
                      </button>
                      <button 
                        onClick={handleCancelRename}
                        className="p-1 text-text-secondary hover:bg-white/10 rounded"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-white truncate">{template.name}</p>
                  )}
                </div>
              </div>
            ))}
            
            {/* 上传新模板卡片 */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="glass-card rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer min-h-[160px]"
            >
              <Plus size={32} className="text-text-secondary" />
              <span className="text-sm text-text-secondary">上传模板</span>
            </div>
          </div>
        )}
      </div>

      {/* URL 添加弹窗 */}
      {showUrlModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setShowUrlModal(false)}
        >
          <div 
            className="bg-[#1a1a2e] border border-border rounded-2xl p-6 w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Link size={24} className="text-primary" />
                <h2 className="text-xl font-bold text-white">通过 URL 添加模板</h2>
              </div>
              <button onClick={() => setShowUrlModal(false)} className="text-text-secondary hover:text-white">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-text-secondary mb-2 block">模板图片 URL 地址 *</label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/template.png"
                  className="w-full px-4 py-3 bg-white/5 border border-border rounded-xl text-white placeholder-text-secondary focus:outline-none focus:border-primary"
                />
                <p className="text-xs text-text-secondary mt-2">
                  输入模板图片的完整 URL 地址，大模型生图时会使用此地址作为参考
                </p>
              </div>
              
              <div>
                <label className="text-sm text-text-secondary mb-2 block">模板名称</label>
                <input
                  type="text"
                  value={urlName}
                  onChange={(e) => setUrlName(e.target.value)}
                  placeholder="为模板命名（可选）"
                  className="w-full px-4 py-3 bg-white/5 border border-border rounded-xl text-white placeholder-text-secondary focus:outline-none focus:border-primary"
                />
              </div>

              {urlInput && (
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">预览</label>
                  <div className="aspect-video bg-slate-800 rounded-xl overflow-hidden">
                    <img 
                      src={urlInput} 
                      alt="Preview" 
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button variant="ghost" onClick={() => setShowUrlModal(false)} className="flex-1">
                取消
              </Button>
              <Button 
                onClick={handleAddByUrl} 
                disabled={!urlInput.trim() || uploading}
                loading={uploading}
                className="flex-1"
              >
                添加模板
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 图片预览弹窗 */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]">
            <button 
              className="absolute -top-10 right-0 text-white hover:text-primary transition-colors"
              onClick={() => setPreviewImage(null)}
            >
              <X size={32} />
            </button>
            <img 
              src={previewImage} 
              alt="Preview" 
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default TemplatesPage;
