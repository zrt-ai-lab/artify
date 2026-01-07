import { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  Sparkles, ArrowLeft, Download, RefreshCw, Loader2, Edit2, Package, X, ZoomIn, 
  Image as ImageIcon, Wand2, FileText, Settings, Eye, FileDown, Archive, ChevronRight
} from 'lucide-react';
import { articleApi } from '@/services/api';
import { STYLE_OPTIONS } from './styles';

const API_BASE = 'http://localhost:8001/api/v1';

// 图片尺寸选项 - 按类型分组
const SIZE_CATEGORIES = {
  square: {
    name: '正方形',
    icon: '⬜',
    sizes: [
      { value: '1024x1024', label: '1024×1024' }
    ]
  },
  landscape: {
    name: '横向',
    icon: '🖼️',
    sizes: [
      { value: '1792x1024', label: '1792×1024' },
      { value: '1536x1024', label: '1536×1024' },
      { value: '1344x768', label: '1344×768' },
      { value: '1248x832', label: '1248×832' },
      { value: '1184x864', label: '1184×864' },
      { value: '1152x896', label: '1152×896' },
      { value: '1536x672', label: '1536×672' }
    ]
  },
  portrait: {
    name: '纵向',
    icon: '📱',
    sizes: [
      { value: '1024x1792', label: '1024×1792' },
      { value: '1024x1536', label: '1024×1536' },
      { value: '768x1344', label: '768×1344' },
      { value: '832x1248', label: '832×1248' },
      { value: '864x1184', label: '864×1184' },
      { value: '896x1152', label: '896×1152' }
    ]
  }
};

// 步骤（合并提示词预览和生成结果）
type Step = 'input' | 'analyze' | 'generate';
const STEPS = [
  { key: 'input', label: '输入文章', icon: FileText },
  { key: 'analyze', label: '绘境一览', icon: Eye },
  { key: 'generate', label: '生成结果', icon: ImageIcon },
];

interface ArticleAnalysis {
  title: string;
  article_type_name: string;
  article_type_icon: string;
  emotion_tone: string;
  target_audience: string;
  content_style: string;
  keywords: string[];
  recommended_style_name: string;
  structured_content?: { summary: string; main_points: string[]; story_arc: string };
  characters: Array<{ name: string; role: string; appearance: string; personality?: string; clothing_style?: string; source_quote?: string }>;
  scenes: Array<{ name: string; scene_type?: string; environment: string; atmosphere?: string; lighting: string; key_objects?: string; source_quote?: string }>;
}

interface ImagePrompt {
  id: string;
  index: number;
  scene_name: string;
  content_summary: string;
  prompt: string;
  image_url?: string;
}

// 格式化提示词显示 - 完整版，与后端发送内容一致
const formatPrompt = (prompt: string) => {
  const parts: { label: string; content: string; color: string }[] = [];
  
  // 提取风格锁定 + 风格前缀（完整显示到【尺寸】或【人物锁定】前）
  const styleMatch = prompt.match(/【风格锁定】([\s\S]*?)(?=【尺寸】|【人物锁定】|$)/);
  if (styleMatch) {
    parts.push({ label: '🎨 风格', content: styleMatch[0].trim(), color: 'text-violet-400' });
  }
  
  // 提取画面内容（匹配【本幕画面】或【画面内容】或【全文摘要】，终止于下一个【】标签或"人物形象"）
  const contentMatch = prompt.match(/【(?:本幕画面|画面内容|全文摘要)】([\s\S]*?)(?=【人物锁定】|【风格一致性】|人物形象[:：]|场景氛围|超清画质|封面图|$)/);
  if (contentMatch) {
    parts.push({ label: '📄 画面内容', content: contentMatch[1].trim(), color: 'text-blue-400' });
  } else {
    // 尝试匹配封面特有的结构（多个【】标签）
    const coverContentMatch = prompt.match(/【全文摘要】([\s\S]*?)【主要人物】([\s\S]*?)【代表场景】([\s\S]*?)(?=【原文精华】|【创意构思】|人物形象|$)/);
    if (coverContentMatch) {
      const coverContent = `摘要：${coverContentMatch[1].trim()}\n人物：${coverContentMatch[2].trim()}\n场景：${coverContentMatch[3].trim()}`;
      parts.push({ label: '📄 画面内容', content: coverContent, color: 'text-blue-400' });
    }
  }
  
  // 提取人物形象（从【人物锁定】或"人物形象:"开始，到"本图人物与系列"或"场景氛围"结束）
  const charMatch = prompt.match(/(?:【人物锁定】|人物形象[:：])([\s\S]*?本图人物与系列[^。]*。)/);
  if (charMatch) {
    parts.push({ label: '👤 人物', content: charMatch[1].trim(), color: 'text-green-400' });
  } else {
    // 兜底：没有"本图人物与系列"时，截止到【本幕画面】或场景氛围
    const charMatch2 = prompt.match(/(?:【人物锁定】|人物形象[:：])([\s\S]*?)(?=【本幕画面】|场景氛围|配色[:：]|$)/);
    if (charMatch2) {
      parts.push({ label: '👤 人物', content: charMatch2[1].trim(), color: 'text-green-400' });
    }
  }
  
  // 提取场景氛围
  const sceneMatch = prompt.match(/场景氛围[^:：]*[:：]([\s\S]*?)(?=配色[:：]|【画面关键】|超清画质|封面图|$)/);
  if (sceneMatch) {
    parts.push({ label: '🏠 场景', content: sceneMatch[1].trim(), color: 'text-yellow-400' });
  }
  
  // 提取配色和尺寸（合并显示）
  const colorMatch = prompt.match(/配色[:：]([\s\S]*?)(?=【画面关键】|超清画质|封面图|$)/);
  const sizeMatch = prompt.match(/【尺寸】([^。【]+)/);
  const colorAndSize: string[] = [];
  if (sizeMatch) colorAndSize.push(`📐 ${sizeMatch[1].trim()}`);
  if (colorMatch) colorAndSize.push(colorMatch[1].trim());
  if (colorAndSize.length > 0) {
    parts.push({ label: '🎨 配色/尺寸', content: colorAndSize.join(' | '), color: 'text-pink-400' });
  }
  
  // 提取画面关键（动作 + 元素 + 情节连贯）
  const keyMatch = prompt.match(/【画面关键】([\s\S]*?)(?=超清画质|封面图|【风格一致性】|【禁止】|$)/);
  if (keyMatch) {
    parts.push({ label: '⭐ 关键', content: keyMatch[1].trim(), color: 'text-orange-400' });
  }
  
  // 如果没有【画面关键】标签，尝试匹配 key_action 和 key_elements 格式
  if (!keyMatch) {
    const actionMatch = prompt.match(/动作[:：]([^；;。]+)/);
    const elementsMatch = prompt.match(/元素[:：]([^。]+)/);
    if (actionMatch || elementsMatch) {
      const keyParts = [];
      if (actionMatch) keyParts.push(`动作：${actionMatch[1].trim()}`);
      if (elementsMatch) keyParts.push(`元素：${elementsMatch[1].trim()}`);
      parts.push({ label: '⭐ 关键', content: keyParts.join('；'), color: 'text-orange-400' });
    }
  }
  
  // 提取画质和一致性要求（超清画质...【风格一致性】...【禁止】...）
  const qualityMatch = prompt.match(/超清画质[\s\S]*$/);
  if (qualityMatch) {
    parts.push({ label: '✨ 画质', content: qualityMatch[0].trim(), color: 'text-gray-400' });
  }
  
  // 如果没有匹配到任何结构，直接返回原文
  if (parts.length === 0) {
    return <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{prompt}</p>;
  }
  
  return (
    <div className="space-y-3">
      {parts.map((part, i) => (
        <div key={i} className="border-l-2 border-white/10 pl-3">
          <span className={`${part.color} text-xs font-medium block mb-1`}>{part.label}</span>
          <span className="text-white/70 text-xs leading-relaxed whitespace-pre-wrap">{part.content}</span>
        </div>
      ))}
    </div>
  );
};

const ArticleIllustrator = () => {
  const [step, setStep] = useState<Step>('input');
  const [content, setContent] = useState('');
  const [imageCount, setImageCount] = useState(5);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<{ stage: string; progress: number; message: string } | null>(null);
  const [analysis, setAnalysis] = useState<ArticleAnalysis | null>(null);
  const [selectedStyle, setSelectedStyle] = useState('tech_future');
  const [sizeCategory, setSizeCategory] = useState<'square' | 'landscape' | 'portrait'>('square');
  const [imageSize, setImageSize] = useState('1:1');
  const [resolution, setResolution] = useState<'1K' | '2K' | '4K'>('2K');
  const [generatingPrompts, setGeneratingPrompts] = useState(false);
  const [imagePrompts, setImagePrompts] = useState<ImagePrompt[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<ImagePrompt[]>([]);
  const [previewImage, setPreviewImage] = useState<ImagePrompt | null>(null);
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set());
  const [exportingZip, setExportingZip] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingWechat, setExportingWechat] = useState(false);
  const [exportingXhs, setExportingXhs] = useState(false);
  const [exportingComic, setExportingComic] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [rawImageSlots, setRawImageSlots] = useState<any[]>([]);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [showRawPrompt, setShowRawPrompt] = useState<Record<string, boolean>>({});
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [editingPromptValue, setEditingPromptValue] = useState('');

  // Step 1 -> Step 2: 分析文章
  const handleAnalyze = async () => {
    if (!content.trim()) return;
    setAnalyzing(true);
    setAnalysisProgress(null);
    try {
      const response = await fetch(`${API_BASE}/article/analyze-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, user_requirement: '', image_count: imageCount })
      });
      if (!response.ok) throw new Error('分析请求失败');
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('无法读取响应流');
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const eventBlocks = buffer.split('\n\n');
        buffer = eventBlocks.pop() || '';
        for (const block of eventBlocks) {
          if (!block.trim()) continue;
          const lines = block.split('\n');
          let currentEvent = '', currentData = '';
          for (const line of lines) {
            if (line.startsWith('event: ')) currentEvent = line.slice(7).trim();
            else if (line.startsWith('data: ')) currentData = line.slice(6);
          }
          if (currentEvent && currentData) {
            try {
              const data = JSON.parse(currentData);
              if (currentEvent === 'progress') {
                setAnalysisProgress({ stage: data.stage || '', progress: data.progress || 0, message: data.message || '' });
              } else if (currentEvent === 'complete' && data.success) {
                const profile = data.article_profile;
                setAnalysis({
                  title: profile.title || '未命名文章',
                  article_type_name: profile.article_type_name || '',
                  article_type_icon: profile.article_type_icon || '📝',
                  emotion_tone: profile.emotion_tone || '',
                  target_audience: profile.target_audience || '',
                  content_style: profile.content_style || '',
                  keywords: profile.unified_context?.key_elements || [],
                  recommended_style_name: profile.recommended_style_name || '',
                  structured_content: profile.structured_content,
                  characters: profile.characters || [],
                  scenes: profile.scenes || []
                });
                setRawImageSlots(profile.image_slots || []);
                if (profile.recommended_style) setSelectedStyle(profile.recommended_style);
                setStep('analyze');
              } else if (currentEvent === 'error') throw new Error(data.error || '分析失败');
            } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
          }
        }
      }
    } catch (error) {
      alert('分析失败：' + (error instanceof Error ? error.message : '请重试'));
    } finally {
      setAnalyzing(false);
      setAnalysisProgress(null);
    }
  };

  // 停止生成
  const handleStopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      setGenerating(false);
    }
  };

  // Step 2 -> Step 3: 生成提示词（替换风格前缀和尺寸）
  const handleGeneratePrompts = async () => {
    if (!analysis || rawImageSlots.length === 0) return alert('请先完成文章分析');
    setGeneratingPrompts(true);
    const controller = new AbortController();
    setAbortController(controller);
    try {
      // 获取用户选择的风格信息（使用详细的 prompt_prefix）
      const selectedStyleInfo = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      const newStylePrefix = selectedStyleInfo?.prompt_prefix || `${selectedStyleInfo?.name}，${selectedStyleInfo?.desc}，`;
      
      // 尺寸标签
      const sizeDescMap: Record<string, string> = { '1:1': '正方形构图', '16:9': '横版构图', '9:16': '竖版构图' };
      const sizeDesc = sizeDescMap[imageSize] || '正方形构图';
      const newSizeTag = `【尺寸】${imageSize} ${sizeDesc}。`;
      
      const prompts = rawImageSlots.map((slot: any, idx: number) => {
        let updatedPrompt = slot.prompt || '';
        
        // 1. 替换风格锁定（完全替换原有风格部分）
        const newStyleBlock = `【风格锁定】${selectedStyleInfo?.name}风格，全系列统一风格，禁止切换到其他风格。${newStylePrefix}`;
        
        // 检查是否已有【风格锁定】
        if (updatedPrompt.includes('【风格锁定】')) {
          // 替换从【风格锁定】到下一个【】标签之间的内容
          updatedPrompt = updatedPrompt.replace(/【风格锁定】[\s\S]*?(?=【人物锁定】|【本幕画面】|人物形象|$)/, newStyleBlock);
        } else {
          // 在开头添加风格锁定
          updatedPrompt = newStyleBlock + updatedPrompt;
        }
        
        // 2. 处理尺寸标签
        // 先移除已有的尺寸标签
        updatedPrompt = updatedPrompt.replace(/【尺寸】[^。【]+。?/g, '');
        
        // 在【人物锁定】或【本幕画面】前插入尺寸标签
        const insertMarkers = ['【人物锁定】', '【本幕画面】', '人物形象'];
        let inserted = false;
        for (const marker of insertMarkers) {
          const markerPos = updatedPrompt.indexOf(marker);
          if (markerPos > 0) {
            updatedPrompt = updatedPrompt.slice(0, markerPos) + newSizeTag + updatedPrompt.slice(markerPos);
            inserted = true;
            break;
          }
        }
        if (!inserted) {
          // 如果没有找到标记，在风格锁定后添加
          updatedPrompt = updatedPrompt.replace(newStyleBlock, newStyleBlock + newSizeTag);
        }
        
        return { 
          id: slot.id || `img_${idx}`, 
          index: slot.index || idx + 1, 
          scene_name: slot.scene_name || `第${idx}幕`, 
          content_summary: slot.content_summary || '', 
          prompt: updatedPrompt 
        };
      });
      setImagePrompts(prompts);
      setStep('generate');
      setGenerating(true);
      setGeneratedImages([]);
      
      // 直接在这里执行生成逻辑
      try {
        const styleInfo = STYLE_OPTIONS.find(s => s.id === selectedStyle);
        const unified_context = { theme: analysis?.title || '', visual_style: styleInfo?.name || '', color_scheme: styleInfo?.desc || '', mood: analysis?.emotion_tone || '', key_elements: analysis?.keywords || [], style_prompt_prefix: '', image_size: imageSize, resolution: resolution };
        const image_slots = prompts.map(p => ({ id: p.id, index: p.index, scene_name: p.scene_name, scene_reason: '', content_summary: p.content_summary, prompt: p.prompt, status: 'pending' }));
        const response = await fetch(`${API_BASE}/article/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unified_context, image_slots }), signal: controller.signal });
        if (!response.ok) throw new Error('生成请求失败');
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        if (!reader) throw new Error('无法读取响应流');
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const eventBlocks = buffer.split('\n\n');
          buffer = eventBlocks.pop() || '';
          for (const block of eventBlocks) {
            if (!block.trim()) continue;
            const lines = block.split('\n');
            let currentEvent = '', currentData = '';
            for (const line of lines) {
              if (line.startsWith('event: ')) currentEvent = line.slice(7).trim();
              else if (line.startsWith('data: ')) currentData = line.slice(6);
            }
            if (currentEvent && currentData) {
              try {
                const data = JSON.parse(currentData);
                if (currentEvent === 'image_done' && data.success) {
                  const original = prompts.find(p => p.id === data.slot_id);
                  if (original) {
                    const newImage = { ...original, index: data.index || original.index, image_url: `http://localhost:8001${data.url}` };
                    setGeneratedImages(prev => [...prev, newImage].sort((a, b) => a.index - b.index));
                  }
                }
              } catch {}
            }
          }
        }
      } catch (e: any) { 
        if (e.name !== 'AbortError') alert('生成失败，请重试'); 
      }
      finally { setGenerating(false); setAbortController(null); }
    } finally { setGeneratingPrompts(false); }
  };

  // 编辑提示词
  const startEdit = (p: ImagePrompt) => { setEditingId(p.id); setEditValue(p.prompt); };
  const saveEdit = () => { setImagePrompts(prev => prev.map(p => p.id === editingId ? { ...p, prompt: editValue } : p)); setEditingId(null); };
  const cancelEdit = () => { setEditingId(null); setEditValue(''); };

  // Step 3 -> Step 4: 生成图片
  const handleGenerate = async () => {
    setGenerating(true);
    setGeneratedImages([]);
    setStep('generate');
    try {
      const styleInfo = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      const unified_context = { theme: analysis?.title || '', visual_style: styleInfo?.name || '', color_scheme: styleInfo?.desc || '', mood: analysis?.emotion_tone || '', key_elements: analysis?.keywords || [], style_prompt_prefix: '', image_size: imageSize, resolution: resolution };
      const image_slots = imagePrompts.map(p => ({ id: p.id, index: p.index, scene_name: p.scene_name, scene_reason: '', content_summary: p.content_summary, prompt: p.prompt, status: 'pending' }));
      const response = await fetch(`${API_BASE}/article/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unified_context, image_slots }) });
      if (!response.ok) throw new Error('生成请求失败');
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('无法读取响应流');
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const eventBlocks = buffer.split('\n\n');
        buffer = eventBlocks.pop() || '';
        for (const block of eventBlocks) {
          if (!block.trim()) continue;
          const lines = block.split('\n');
          let currentEvent = '', currentData = '';
          for (const line of lines) {
            if (line.startsWith('event: ')) currentEvent = line.slice(7).trim();
            else if (line.startsWith('data: ')) currentData = line.slice(6);
          }
          if (currentEvent && currentData) {
            try {
              const data = JSON.parse(currentData);
              if (currentEvent === 'image_done' && data.success) {
                const original = imagePrompts.find(p => p.id === data.slot_id);
                if (original) {
                  const newImage = { ...original, index: data.index || original.index, image_url: `http://localhost:8001${data.url}` };
                  setGeneratedImages(prev => [...prev, newImage].sort((a, b) => a.index - b.index));
                }
              }
            } catch {}
          }
        }
      }
    } catch { alert('生成失败，请重试'); }
    finally { setGenerating(false); }
  };

  // 单张重新生成（支持多个并发）
  const handleRegenerate = async (p: ImagePrompt) => {
    // 添加到正在生成的集合
    setRegeneratingIds(prev => new Set(prev).add(p.id));
    try {
      const styleInfo = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      const response = await fetch(`${API_BASE}/article/generate-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unified_context: { theme: '', visual_style: styleInfo?.name || '', color_scheme: styleInfo?.desc || '', mood: '', key_elements: [], style_prompt_prefix: '' }, image_slots: [{ id: p.id, index: p.index, scene_name: p.scene_name, scene_reason: '', content_summary: p.content_summary, prompt: p.prompt, status: 'pending' }] })
      });
      const data = await response.json();
      if (data.success && data.images.length > 0) {
        setGeneratedImages(prev => prev.map(g => g.id === p.id ? { ...g, image_url: `http://localhost:8001${data.images[0].url}` } : g));
        if (previewImage?.id === p.id) setPreviewImage(prev => prev ? { ...prev, image_url: `http://localhost:8001${data.images[0].url}` } : null);
      }
    } finally {
      // 从集合中移除
      setRegeneratingIds(prev => {
        const next = new Set(prev);
        next.delete(p.id);
        return next;
      });
    }
  };

  const downloadImage = async (url: string, name: string) => {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  };

  const goBack = () => { if (step === 'analyze') setStep('input'); else if (step === 'generate') setStep('analyze'); };
  const reset = () => { setStep('input'); setContent(''); setAnalysis(null); setImagePrompts([]); setGeneratedImages([]); };

  const stepIndex = STEPS.findIndex(s => s.key === step);

  return (
    <AppLayout fullWidth>
      <div className="h-full flex flex-col">
        {/* 步骤指示器 */}
        <div className="flex-shrink-0 py-4 border-b border-white/5">
          <div className="flex items-center justify-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${stepIndex === i ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white' : stepIndex > i ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-gray-500'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${stepIndex === i ? 'bg-white/20' : stepIndex > i ? 'bg-green-500/30' : 'bg-white/10'}`}>{stepIndex > i ? '✓' : i + 1}</span>
                  <span className="text-sm font-medium">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && <div className={`w-8 h-0.5 mx-2 ${stepIndex > i ? 'bg-green-500' : 'bg-white/10'}`} />}
              </div>
            ))}
          </div>
        </div>

        {/* 步骤内容 */}
        <div className="flex-1 overflow-hidden py-4 px-6">
          {/* Step 1: 输入文章 */}
          {step === 'input' && (
            <div className="h-full flex flex-col">
              <div className="flex-shrink-0 flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white">🌈 文字绘境</h2>
                  <p className="text-gray-400 text-sm">粘贴文章/故事内容，AI 将智能分析并生成系列配图</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-sm">配图：</span>
                    <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
                      <button onClick={() => setImageCount(Math.max(1, imageCount - 1))} disabled={imageCount <= 1 || analyzing} className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30"><span className="text-white text-sm">−</span></button>
                      <span className="w-8 text-center text-white font-bold">{imageCount}</span>
                      <button onClick={() => setImageCount(imageCount + 1)} disabled={analyzing} className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30"><span className="text-white text-sm">+</span></button>
                    </div>
                    <span className="text-gray-500 text-sm">张</span>
                  </div>
                  <button onClick={handleAnalyze} disabled={!content.trim() || analyzing} className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50">
                    {analyzing ? <><Loader2 size={16} className="animate-spin" /> 分析中...</> : <><Sparkles size={16} /> 开始分析</>}
                  </button>
                </div>
              </div>
              {analyzing && analysisProgress && (
                <div className="flex-shrink-0 mb-4 bg-white/5 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white/70 text-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin text-violet-500" />{analysisProgress.stage}: {analysisProgress.message}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-violet-500 text-sm font-medium">{analysisProgress.progress}%</span>
                      <button onClick={() => { setAnalyzing(false); setAnalysisProgress(null); }} className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded hover:bg-red-500/30">停止</button>
                    </div>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-violet-500 to-purple-600 rounded-full transition-all duration-500" style={{ width: `${analysisProgress.progress}%` }} /></div>
                </div>
              )}
              <div className="flex-1 relative">
                <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="请输入文章/故事内容，AI将为您智能分析并生成系列配图..." className="absolute inset-0 w-full h-full p-4 bg-[#0d0d0d] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none" />
                <div className="absolute bottom-3 right-3 text-gray-500 text-sm pointer-events-none">{content.length} 字</div>
              </div>
            </div>
          )}

          {/* Step 2: 分析结果 + 配置 */}
          {step === 'analyze' && analysis && (
            <div className="h-full flex flex-col">
              <div className="flex-shrink-0 flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white">🎨 绘境一览</h2>
                  <p className="text-gray-400 text-sm">查看分析结果和分段详情，确认后开始生图</p>
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={() => setShowStylePicker(!showStylePicker)} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white text-sm hover:border-violet-500"><span>{STYLE_OPTIONS.find(s => s.id === selectedStyle)?.icon}</span><span>{STYLE_OPTIONS.find(s => s.id === selectedStyle)?.name}</span><span className="text-white/40">▾</span></button>
                  <div className="flex items-center gap-3">
                    {/* 比例选择 */}
                    <div className="flex items-center gap-2">
                      <span className="text-white/40 text-xs">比例:</span>
                      <select value={imageSize} onChange={(e) => setImageSize(e.target.value)} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs text-white">
                        <optgroup label="正方形">
                          <option value="1:1">1:1</option>
                        </optgroup>
                        <optgroup label="横向">
                          <option value="16:9">16:9</option>
                          <option value="3:2">3:2</option>
                          <option value="4:3">4:3</option>
                          <option value="21:9">21:9</option>
                        </optgroup>
                        <optgroup label="纵向">
                          <option value="9:16">9:16</option>
                          <option value="2:3">2:3</option>
                          <option value="3:4">3:4</option>
                        </optgroup>
                      </select>
                    </div>
                    {/* 分辨率选择 */}
                    <div className="flex items-center gap-2">
                      <span className="text-white/40 text-xs">分辨率:</span>
                      <div className="flex gap-1">
                        {(['1K', '2K', '4K'] as const).map(r => (
                          <button key={r} onClick={() => setResolution(r)} className={`px-2 py-1 rounded text-xs transition-all ${resolution === r ? 'bg-violet-500 text-white' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}>{r}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button onClick={goBack} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 text-gray-400 rounded-lg hover:bg-white/10 text-sm"><ArrowLeft size={14} /> 返回</button>
                  <button onClick={handleGeneratePrompts} disabled={generatingPrompts} className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50">{generatingPrompts ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{generatingPrompts ? '生成中...' : '开始生图'}</button>
                </div>
              </div>
              {showStylePicker && (<><div className="fixed inset-0 z-40" onClick={() => setShowStylePicker(false)} /><div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-[600px] bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-white/20 shadow-2xl p-4"><div className="flex items-center justify-between mb-3"><h3 className="text-white font-medium">🎨 选择视觉风格</h3><button onClick={() => setShowStylePicker(false)} className="p-1 hover:bg-white/10 rounded"><X size={16} className="text-white/50" /></button></div><div className="grid grid-cols-4 gap-2 max-h-[300px] overflow-y-auto pr-1">{STYLE_OPTIONS.map(s => (<button key={s.id} onClick={() => { setSelectedStyle(s.id); setShowStylePicker(false); }} className={`p-2 rounded-xl border text-left transition-all ${selectedStyle === s.id ? 'border-violet-500 bg-violet-500/20' : 'border-white/10 hover:border-white/30 bg-white/5'}`}><div className="flex items-center gap-1.5"><span className="text-base">{s.icon}</span><span className="text-white font-medium text-xs">{s.name}</span></div><p className="text-white/40 text-[10px] mt-1 line-clamp-1">{s.desc}</p></button>))}</div></div></>)}
              <div className="flex-1 relative">
                <div className="absolute inset-0 bg-[#0d0d0d] border border-white/10 rounded-xl overflow-y-auto p-6">
                  <div className="bg-gradient-to-r from-violet-500/20 to-purple-500/20 rounded-2xl p-6 border border-white/10 mb-6">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-14 h-14 rounded-xl bg-violet-500/30 flex items-center justify-center text-3xl">{analysis.article_type_icon}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1"><h2 className="text-xl font-bold text-white">{analysis.title}</h2><span className="px-2 py-0.5 bg-violet-500/30 text-violet-400 text-xs rounded-full">{analysis.article_type_name}</span></div>
                        <p className="text-white/60 text-sm leading-relaxed">{analysis.structured_content?.summary}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-3 mb-4">
                      <div className="bg-black/20 rounded-xl p-3"><span className="text-white/40 text-xs">🎭 情感基调</span><p className="text-white font-medium text-sm mt-1">{analysis.emotion_tone || '-'}</p></div>
                      <div className="bg-black/20 rounded-xl p-3"><span className="text-white/40 text-xs">👥 目标受众</span><p className="text-white font-medium text-sm mt-1">{analysis.target_audience || '-'}</p></div>
                      <div className="bg-black/20 rounded-xl p-3"><span className="text-white/40 text-xs">✍️ 内容风格</span><p className="text-white font-medium text-sm mt-1">{analysis.content_style || '-'}</p></div>
                      <div className="bg-black/20 rounded-xl p-3"><span className="text-white/40 text-xs">🎨 推荐风格</span><p className="text-white font-medium text-sm mt-1">{analysis.recommended_style_name || '-'}</p></div>
                    </div>
                    {analysis.keywords.length > 0 && (<div className="bg-black/20 rounded-xl p-3 mb-4"><span className="text-white/40 text-xs">🏷️ 关键元素</span><div className="flex flex-wrap gap-2 mt-2">{analysis.keywords.map((k, i) => (<span key={i} className="px-3 py-1 bg-violet-500/20 text-violet-400 rounded-full text-xs">{k}</span>))}</div></div>)}
                    {analysis.structured_content?.main_points && analysis.structured_content.main_points.length > 0 && (<div className="bg-black/20 rounded-xl p-3 mb-4"><span className="text-white/40 text-xs">📌 核心要点</span><ul className="mt-2 space-y-1">{analysis.structured_content.main_points.map((point, i) => (<li key={i} className="text-white/80 text-sm flex items-start gap-2"><span className="text-violet-400">•</span><span>{point}</span></li>))}</ul></div>)}
                    {analysis.structured_content?.story_arc && (<div className="bg-black/20 rounded-xl p-3"><span className="text-white/40 text-xs">📖 故事线索</span><p className="text-white/70 text-sm mt-1">{analysis.structured_content.story_arc}</p></div>)}
                  </div>
                  {/* 人物/场景画像 */}
                  {(analysis.characters.length > 0 || analysis.scenes.length > 0) && (
                    <div className={`grid gap-4 mb-6 ${analysis.characters.length > 0 && analysis.scenes.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {analysis.characters.length > 0 && (<div className="bg-white/5 rounded-xl p-4 border border-white/10"><span className="text-white/60 text-sm font-medium">👤 人物画像</span><div className="mt-3 space-y-3">{analysis.characters.map((char, i) => (<div key={i} className="bg-black/30 rounded-lg p-3"><div className="flex items-center gap-2 mb-2"><span className="text-white font-medium">{char.name}</span>{char.role && <span className="px-2 py-0.5 bg-violet-500/20 text-violet-400 text-xs rounded">{char.role}</span>}</div>{char.appearance && <div className="mb-1"><span className="text-white/40 text-xs">👁️ 外貌：</span><span className="text-white/70 text-xs ml-1">{char.appearance}</span></div>}{char.clothing_style && <div className="mb-1"><span className="text-white/40 text-xs">👔 服饰：</span><span className="text-white/70 text-xs ml-1">{char.clothing_style}</span></div>}{char.personality && <div className="mb-1"><span className="text-white/40 text-xs">💭 性格：</span><span className="text-white/70 text-xs ml-1">{char.personality}</span></div>}{char.source_quote && <div className="mt-2 pt-2 border-t border-white/10"><span className="text-white/30 text-xs">📖 依据：</span><p className="text-white/50 text-xs mt-0.5 italic">"{char.source_quote}"</p></div>}</div>))}</div></div>)}
                      {analysis.scenes.length > 0 && (<div className="bg-white/5 rounded-xl p-4 border border-white/10"><span className="text-white/60 text-sm font-medium">🏠 场景画像</span><div className="mt-3 space-y-3">{analysis.scenes.map((scene, i) => (<div key={i} className="bg-black/30 rounded-lg p-3"><div className="flex items-center gap-2 mb-2"><span className="text-white font-medium">{scene.name}</span>{scene.scene_type && <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">{scene.scene_type}</span>}</div>{scene.environment && <div className="mb-1"><span className="text-white/40 text-xs">🌍 环境：</span><span className="text-white/70 text-xs ml-1">{scene.environment}</span></div>}{scene.atmosphere && <div className="mb-1"><span className="text-white/40 text-xs">🌤️ 氛围：</span><span className="text-white/70 text-xs ml-1">{scene.atmosphere}</span></div>}{scene.lighting && <div className="mb-1"><span className="text-white/40 text-xs">💡 光线：</span><span className="text-white/70 text-xs ml-1">{scene.lighting}</span></div>}{scene.key_objects && <div className="mb-1"><span className="text-white/40 text-xs">📦 物体：</span><span className="text-white/70 text-xs ml-1">{scene.key_objects}</span></div>}{scene.source_quote && <div className="mt-2 pt-2 border-t border-white/10"><span className="text-white/30 text-xs">📖 依据：</span><p className="text-white/50 text-xs mt-0.5 italic">"{scene.source_quote}"</p></div>}</div>))}</div></div>)}
                    </div>
                  )}
                  
                  {/* 分段一览 */}
                  {rawImageSlots.length > 0 && (
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <span className="text-white/60 text-sm font-medium">📸 分段一览（共 {rawImageSlots.length} 幕）</span>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        {rawImageSlots.map((slot: any, i: number) => (
                          <div key={slot.id || i} className="bg-black/30 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="w-6 h-6 rounded-full bg-violet-500/30 text-violet-400 flex items-center justify-center text-xs font-bold">{i + 1}</span>
                              <span className="text-white font-medium text-sm">{slot.scene_name || `第${i + 1}幕`}</span>
                            </div>
                            {slot.content_summary && (
                              <p className="text-white/50 text-xs leading-relaxed line-clamp-3">{slot.content_summary}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: 生成结果 - 左右布局（合并了提示词预览） */}
          {step === 'generate' && (
            <div className="h-full flex flex-col">
              <div className="flex-shrink-0 flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">{generating ? <><Loader2 size={20} className="animate-spin text-violet-500" />正在生成 {imagePrompts.length} 张配图...</> : <>🎉 生成完成 <span className="text-violet-500">{generatedImages.length}</span> 张</>}</h2>
                  <p className="text-gray-400 text-sm">点击图片可放大预览，支持重新生成和下载</p>
                </div>
                <div className="flex items-center gap-3">
                  {generating && (
                    <button onClick={handleStopGeneration} className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 text-sm">
                      <X size={14} /> 停止生成
                    </button>
                  )}
                  <button onClick={goBack} disabled={generating} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 text-gray-400 rounded-lg hover:bg-white/10 text-sm disabled:opacity-30 disabled:cursor-not-allowed"><ArrowLeft size={14} /> 返回</button>
                  <button onClick={reset} disabled={generating} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 text-gray-400 rounded-lg hover:bg-white/10 text-sm disabled:opacity-30 disabled:cursor-not-allowed"><RefreshCw size={14} /> 重新开始</button>
                  <div className="relative">
                    <button onClick={() => setShowExportMenu(!showExportMenu)} disabled={generating || generatedImages.length === 0} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"><Package size={16} />导出<span className="text-white/60">▾</span></button>
                    {showExportMenu && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                        <div className="absolute right-0 top-full mt-2 w-52 bg-gray-900/95 backdrop-blur-xl rounded-xl border border-white/20 shadow-2xl z-50 p-2">
                          <div className="text-white/40 text-xs px-3 py-1 mb-1">📦 文件格式</div>
                          <button onClick={async () => { setShowExportMenu(false); setExportingZip(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportZip(analysis?.title || '文字绘境', images); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'export.zip'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingZip(false); } }} disabled={exportingZip} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><Archive size={16} className="text-violet-400" />{exportingZip ? '导出中...' : 'ZIP 压缩包'}</button>
                          <button onClick={async () => { setShowExportMenu(false); setExportingPdf(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportPdf(analysis?.title || '文字绘境', images); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'export.pdf'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingPdf(false); } }} disabled={exportingPdf} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><FileDown size={16} className="text-blue-400" />{exportingPdf ? '导出中...' : 'PDF 文档'}</button>
                          
                          <div className="border-t border-white/10 my-2" />
                          <div className="text-white/40 text-xs px-3 py-1 mb-1">📱 微信长图</div>
                          <button onClick={async () => { setShowExportMenu(false); setExportingWechat(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportWechat(analysis?.title || '文字绘境', images, 'images_only'); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'wechat.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingWechat(false); } }} disabled={exportingWechat} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><span className="text-green-400">🖼️</span>{exportingWechat ? '导出中...' : '纯图片拼接'}</button>
                          <button onClick={async () => { setShowExportMenu(false); setExportingWechat(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportWechat(analysis?.title || '文字绘境', images, 'with_title'); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'wechat.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingWechat(false); } }} disabled={exportingWechat} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><span className="text-green-400">📄</span>{exportingWechat ? '导出中...' : '带标题'}</button>
                          <button onClick={async () => { setShowExportMenu(false); setExportingWechat(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportWechat(analysis?.title || '文字绘境', images, 'with_content'); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'wechat.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingWechat(false); } }} disabled={exportingWechat} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><span className="text-green-400">📝</span>{exportingWechat ? '导出中...' : '带标题+画面内容'}</button>
                          
                          <div className="border-t border-white/10 my-2" />
                          <div className="text-white/40 text-xs px-3 py-1 mb-1">📱 其他格式</div>
                          <button onClick={async () => { setShowExportMenu(false); setExportingXhs(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportXiaohongshu(analysis?.title || '文字绘境', images); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'xhs.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingXhs(false); } }} disabled={exportingXhs} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><span className="text-red-400">📕</span>{exportingXhs ? '导出中...' : '小红书笔记'}</button>
                          <button onClick={async () => { setShowExportMenu(false); setExportingComic(true); try { const images = generatedImages.map(g => ({ url: g.image_url?.replace('http://localhost:8001', '') || '', scene_name: g.scene_name, index: g.index, content_summary: g.content_summary || '' })); const result = await articleApi.exportComic(analysis?.title || '文字绘境', images, '2x2'); if (result.success && result.url) { const response = await fetch(`http://localhost:8001${result.url}`); const blob = await response.blob(); const blobUrl = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = blobUrl; a.download = result.filename || 'comic.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(blobUrl); } } finally { setExportingComic(false); } }} disabled={exportingComic} className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-white/10 rounded-lg text-sm"><span className="text-yellow-400">🎬</span>{exportingComic ? '导出中...' : '分格漫画 (2x2)'}</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex-1 relative">
                <div className="absolute inset-0 bg-[#0d0d0d] border border-white/10 rounded-xl overflow-y-auto p-6">
                  <div className="space-y-6">
                    {imagePrompts.map((p, idx) => {
                      const generated = generatedImages.find(g => g.id === p.id);
                      const isLoading = generating && !generated?.image_url;
                      const isOdd = idx % 2 === 0; // 奇数行（0, 2, 4...）图片在左
                      
                      // 图片区块 - 48% 宽度，无标题
                      const imageBlock = (
                        <div className="w-[48%] flex-shrink-0">
                          <div className="aspect-square relative rounded-xl overflow-hidden bg-black/20">
                          {isLoading ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <Loader2 size={32} className="animate-spin text-violet-500 mb-2" />
                              <p className="text-white/60 text-sm">生成中...</p>
                            </div>
                          ) : generated?.image_url ? (
                            <div className="group/img relative w-full h-full">
                              <img src={generated.image_url} alt={p.scene_name} className="w-full h-full object-cover cursor-pointer" onClick={() => setPreviewImage(generated)} />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity flex items-end justify-center pb-4">
                                <div className="flex gap-2">
                                  <button onClick={(e) => { e.stopPropagation(); setPreviewImage(generated); }} className="p-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30"><ZoomIn size={18} /></button>
                                  <button onClick={(e) => { e.stopPropagation(); handleRegenerate(p); }} disabled={regeneratingIds.has(p.id)} className="p-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 disabled:opacity-50">{regeneratingIds.has(p.id) ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}</button>
                                  <button onClick={(e) => { e.stopPropagation(); generated.image_url && downloadImage(generated.image_url, `${idx + 1}_${p.scene_name}.png`); }} className="p-2 bg-violet-500 text-white rounded-lg hover:bg-violet-600"><Download size={18} /></button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-white/20"><ImageIcon size={48} /></div>
                          )}
                          <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-white text-sm font-bold">{idx + 1}</div>
                          </div>
                        </div>
                      );
                      
                      // 提示词区块 - 48% 宽度，可切换格式化/原始/编辑
                      const isEditing = editingPromptId === p.id;
                      const promptBlock = (
                        <div className="w-[48%] flex-shrink-0">
                          <div className="aspect-square bg-black/30 rounded-xl p-4 overflow-y-auto flex flex-col">
                            <div className="flex items-center justify-between mb-3 flex-shrink-0">
                              <span className="text-white/50 text-xs font-medium">🎨 完整提示词</span>
                              <div className="flex items-center gap-2">
                                {isEditing ? (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        // 保存修改
                                        setImagePrompts(prev => prev.map(item => 
                                          item.id === p.id ? { ...item, prompt: editingPromptValue } : item
                                        ));
                                        setEditingPromptId(null);
                                      }}
                                      className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded hover:bg-green-500/30"
                                    >
                                      ✓ 保存
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setEditingPromptId(null); }}
                                      className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded hover:bg-red-500/30"
                                    >
                                      ✕ 取消
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        setEditingPromptId(p.id);
                                        setEditingPromptValue(p.prompt);
                                      }}
                                      className="text-white/40 text-xs hover:text-white/70"
                                    >
                                      ✏️ 编辑
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setShowRawPrompt(prev => ({ ...prev, [p.id]: !prev[p.id] })); }}
                                      className="text-white/40 text-xs hover:text-white/70"
                                    >
                                      {showRawPrompt[p.id] ? '📋 格式化' : '📝 原始'}
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                            {isEditing ? (
                              <textarea
                                value={editingPromptValue}
                                onChange={(e) => setEditingPromptValue(e.target.value)}
                                className="flex-1 w-full bg-black/50 border border-violet-500/50 rounded-lg p-2 text-white/80 text-xs leading-relaxed resize-none focus:outline-none focus:border-violet-500"
                                onClick={(e) => e.stopPropagation()}
                              />
                            ) : showRawPrompt[p.id] ? (
                              <p className="text-white/70 text-xs leading-relaxed whitespace-pre-wrap break-all">{p.prompt}</p>
                            ) : (
                              formatPrompt(p.prompt)
                            )}
                          </div>
                        </div>
                      );
                      
                      return (
                        <div key={p.id}>
                          {/* 渐变分割线（第一幕不显示） */}
                          {idx > 0 && (
                            <div className="h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent mb-6" />
                          )}
                          {/* 标题居中 */}
                          <h3 className="text-white font-medium text-lg mb-3 text-center">{p.scene_name}</h3>
                          {/* 图片和提示词交替 */}
                          <div className="flex gap-4">
                            {isOdd ? (
                              <>
                                {imageBlock}
                                {promptBlock}
                              </>
                            ) : (
                              <>
                                {promptBlock}
                                {imageBlock}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 图片预览弹窗 - 纯图片 */}
      {previewImage && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-8" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setPreviewImage(null)} className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white"><X size={24} /></button>
            <img src={previewImage.image_url} alt={previewImage.scene_name} className="w-full rounded-xl" />
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default ArticleIllustrator;
