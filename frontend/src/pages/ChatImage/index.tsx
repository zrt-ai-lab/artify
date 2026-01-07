import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, ArrowUp, Eye, Download, ImagePlus, X } from 'lucide-react';
import api from '@/services/api';
import AppLayout from '@/components/layout/AppLayout';
import { ImagePreviewModal } from '@/components/common/ImagePreview';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  uploadedImageUrl?: string;  // 用户上传的图片
  loading?: boolean;
  mode?: 'generate' | 'edit';
}

const ChatImage = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<{ file: File; preview: string; base64: string } | null>(null);
  const [lastGeneratedImage, setLastGeneratedImage] = useState<string | null>(null); // 记住上一次生成的图片
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 自动调整输入框高度
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 200) + 'px';
    }
  }, [input]);

  // 处理图片上传
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 检查文件大小（最大 5MB）
    if (file.size > 5 * 1024 * 1024) {
      alert('图片大小不能超过 5MB');
      return;
    }

    // 创建预览和 Base64
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 移除 data:image/xxx;base64, 前缀
      const base64 = result.split(',')[1];
      setUploadedImage({
        file,
        preview: result,
        base64,
      });
    };
    reader.readAsDataURL(file);

    // 重置 input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 移除上传的图片
  const handleRemoveImage = () => {
    setUploadedImage(null);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      uploadedImageUrl: uploadedImage?.preview,  // 显示用户上传的图片
    };

    const loadingMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      loading: true,
    };

    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInput('');
    setLoading(true);

    // 保存并清除上传的图片
    const imageBase64 = uploadedImage?.base64;
    setUploadedImage(null);

    // 如果没有上传新图片，但有上次生成的图片，使用上次的图片继续编辑
    let imageUrlToEdit: string | undefined;
    if (!imageBase64 && lastGeneratedImage && messages.length > 0) {
      imageUrlToEdit = lastGeneratedImage;
    }

    try {
      const response = await api.post('/chat-image/generate', {
        message: input.trim(),
        image_base64: imageBase64,  // 如果有上传图片则传递
        image_url: imageUrlToEdit,  // 如果有上次生成的图片则传递
      });

      const newImageUrl = response.data.image_url ? `http://localhost:8001${response.data.image_url}` : undefined;
      
      const assistantMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: response.data.message,
        imageUrl: newImageUrl,
        mode: response.data.mode,
      };

      // 记住生成的图片，用于下次继续编辑
      if (newImageUrl) {
        setLastGeneratedImage(newImageUrl);
      }

      setMessages(prev => prev.slice(0, -1).concat(assistantMessage));
    } catch (error) {
      console.error('Generate error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: '抱歉，生成失败了，请重试。',
      };
      setMessages(prev => prev.slice(0, -1).concat(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDownload = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `ai_image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  // 清除对话和上次生成的图片
  const handleClearChat = () => {
    setMessages([]);
    setLastGeneratedImage(null);
  };

  const suggestedPrompts = [
    "一张科技感的新闻封面，蓝紫色渐变",
    "简约风格的产品海报，白色背景",
    "动漫风格的城市夕阳插画",
    "商务风格的数据可视化图表背景",
  ];

  return (
    <AppLayout>
    <div className="h-[calc(100vh-64px)] bg-[#0d0d0d] flex flex-col -m-6 rounded-xl overflow-hidden">
      {/* 消息区域 */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          // 空状态 - 欢迎页面
          <div className="h-full flex flex-col items-center justify-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mb-6">
              <Sparkles className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-medium text-white mb-2">AI 图片生成</h1>
            <p className="text-[#8e8ea0] text-center mb-8">描述你想要的图片，AI 帮你生成</p>
            
            {/* 推荐提示词 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
              {suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => setInput(prompt)}
                  className="text-left p-4 rounded-xl border border-[#2f2f2f] hover:bg-[#1a1a1a] transition-colors"
                >
                  <p className="text-sm text-[#ececf1]">{prompt}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          // 消息列表
          <div className="max-w-3xl mx-auto py-8 px-4">
            {messages.map((message) => (
              <div key={message.id} className="mb-6">
                {message.role === 'user' ? (
                  // 用户消息
                  <div className="flex justify-end">
                    <div className="max-w-[85%] bg-[#2f2f2f] rounded-2xl px-5 py-3">
                      {/* 显示用户上传的图片 */}
                      {message.uploadedImageUrl && (
                        <div 
                          className="mb-2 cursor-pointer"
                          onClick={() => setPreviewImage(message.uploadedImageUrl!)}
                        >
                          <img 
                            src={message.uploadedImageUrl} 
                            alt="上传的图片" 
                            className="max-w-[200px] max-h-[150px] object-cover rounded-lg"
                          />
                          <p className="text-xs text-[#8e8ea0] mt-1">📷 编辑此图片</p>
                        </div>
                      )}
                      <p className="text-[#ececf1] whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ) : (
                  // AI 消息
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                      <Sparkles size={16} className="text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {message.loading ? (
                        <div className="flex items-center gap-2 py-2">
                          <div className="w-2 h-2 bg-[#8e8ea0] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-[#8e8ea0] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-[#8e8ea0] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      ) : (
                        <>
                          {message.content && (
                            <p className="text-[#ececf1] whitespace-pre-wrap mb-3">{message.content}</p>
                          )}
                          {message.imageUrl && (
                            <div 
                              className="relative inline-block rounded-xl overflow-hidden cursor-pointer group max-w-md"
                              onClick={() => setPreviewImage(message.imageUrl!)}
                            >
                              <img 
                                src={message.imageUrl} 
                                alt="Generated" 
                                className="w-full h-auto rounded-xl"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setPreviewImage(message.imageUrl!); }}
                                  className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                                  title="预览"
                                >
                                  <Eye size={18} className="text-white" />
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleDownload(message.imageUrl!); }}
                                  className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                                  title="下载"
                                >
                                  <Download size={18} className="text-white" />
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 输入区域 */}
      <div className="p-4 pb-6">
        <div className="max-w-3xl mx-auto">
          {/* 上传图片预览 */}
          {uploadedImage && (
            <div className="mb-3 flex items-start gap-2 p-3 bg-[#1a1a1a] rounded-xl border border-[#2f2f2f]">
              <div className="relative">
                <img 
                  src={uploadedImage.preview} 
                  alt="上传的图片" 
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X size={12} className="text-white" />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#ececf1] font-medium">编辑模式</p>
                <p className="text-xs text-[#8e8ea0] mt-1">将基于此图片进行修改</p>
              </div>
            </div>
          )}

          <div className="relative bg-[#2f2f2f] rounded-2xl">
            {/* 隐藏的文件上传 input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />

            {/* 上传图片按钮 */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="absolute left-3 bottom-3 p-2 rounded-lg hover:bg-[#404040] transition-colors text-[#8e8ea0] hover:text-white disabled:opacity-50"
              title="上传图片进行编辑"
            >
              <ImagePlus size={18} />
            </button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={uploadedImage ? "描述你想要的修改..." : "描述你想生成的图片..."}
              className="w-full pl-12 pr-12 py-3.5 bg-transparent text-[#ececf1] placeholder-[#8e8ea0] focus:outline-none resize-none min-h-[52px] max-h-[200px]"
              rows={1}
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className={`absolute right-2 bottom-2 p-2 rounded-lg transition-all ${
                input.trim() && !loading
                  ? 'bg-white text-black hover:bg-gray-200'
                  : 'bg-[#676767] text-[#2f2f2f] cursor-not-allowed'
              }`}
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <ArrowUp size={18} />
              )}
            </button>
          </div>
          <p className="text-center text-xs text-[#8e8ea0] mt-3">
            {uploadedImage 
              ? "点击左侧图标上传图片，AI 将基于图片进行修改" 
              : lastGeneratedImage 
                ? "💡 继续输入可基于上一张图片进行修改，或上传新图片" 
                : "AI 生成的图片仅供参考，可能与描述有所差异"}
          </p>
          {/* 清除对话按钮 */}
          {messages.length > 0 && (
            <div className="text-center mt-2">
              <button
                onClick={handleClearChat}
                className="text-xs text-[#8e8ea0] hover:text-white transition-colors"
              >
                🗑️ 清除对话，开始新的创作
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 图片预览弹窗 */}
      {previewImage && (
        <ImagePreviewModal 
          src={previewImage} 
          onClose={() => setPreviewImage(null)} 
        />
      )}
    </div>
    </AppLayout>
  );
};

export default ChatImage;
