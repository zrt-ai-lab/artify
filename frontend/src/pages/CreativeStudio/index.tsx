import { useState, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Loader2, Sparkles, ArrowUp, Download, ImageIcon, X,
  Brush, Square, Eraser, ZoomIn, ZoomOut, Trash2, ChevronLeft, 
  ChevronRight, Wand2, RotateCcw, RefreshCw, Edit3, Check, ArrowLeft, GitCompare, Pencil,
  Circle, Triangle, Hexagon, Star, Pentagon, Maximize2
} from 'lucide-react';
import api from '@/services/api';
import AppLayout from '@/components/layout/AppLayout';

// PPT 编辑通信频道 - 与 PPTResultStep 保持一致
const PPT_EDIT_CHANNEL = 'ppt-edit-channel';

// ==================== 类型定义 ====================
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrls?: string[];
  uploadedImageUrl?: string;
  editPreviewUrl?: string;
  loading?: boolean;
}

interface Selection {
  id: string;
  type: 'brush' | 'rect' | 'circle' | 'ellipse' | 'triangle' | 'polygon';
  points?: { x: number; y: number }[];
  bounds?: { x: number; y: number; width: number; height: number };
  color: string;
}

// ==================== 预设颜色 ====================
const PRESET_COLORS = [
  '#ff5050', '#ff9500', '#ffcc00', '#34c759', '#00c7be',
  '#007aff', '#5856d6', '#af52de', '#ff2d55', '#8e8e93'
];

// ==================== 椭圆图标组件 ====================
const EllipseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <ellipse cx="12" cy="12" rx="10" ry="6"/>
  </svg>
);

// ==================== 形状类型 ====================
const SHAPE_TOOLS: { id: string; icon: React.FC<{ size?: number }>; label: string }[] = [
  { id: 'rect', icon: Square as React.FC<{ size?: number }>, label: '矩形' },
  { id: 'circle', icon: Circle as React.FC<{ size?: number }>, label: '圆形' },
  { id: 'ellipse', icon: EllipseIcon, label: '椭圆' },
  { id: 'triangle', icon: Triangle as React.FC<{ size?: number }>, label: '三角形' },
  { id: 'polygon', icon: Hexagon as React.FC<{ size?: number }>, label: '多边形' },
];

// ==================== 生成编辑预览图 ====================
const generateEditPreview = (imageUrl: string, maskDataUrl: string): Promise<string> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const maskImg = new Image();
      maskImg.onload = () => {
        ctx.globalAlpha = 0.4;
        ctx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
        resolve(canvas.toDataURL('image/png'));
      };
      maskImg.src = maskDataUrl;
    };
    img.src = imageUrl;
  });
};

// ==================== 图片对比滑块组件 ====================
const ImageCompareSlider = ({ beforeImage, afterImage, displaySize, onClose }: {
  beforeImage: string;
  afterImage: string;
  displaySize: { width: number; height: number };
  onClose: () => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleMouseUp = () => setIsDragging(false);
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setSliderPos(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
  }, [isDragging]);

  return (
    <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
      <div ref={containerRef} className="relative rounded-lg overflow-hidden shadow-2xl cursor-col-resize select-none"
        style={{ width: displaySize.width, height: displaySize.height }}
        onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
        <img src={afterImage} alt="修改后" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}>
          <img src={beforeImage} alt="原图" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
        </div>
        <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg cursor-col-resize z-10"
          style={{ left: `${sliderPos}%`, transform: 'translateX(-50%)' }} onMouseDown={handleMouseDown}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center" onMouseDown={handleMouseDown}>
            <ChevronLeft size={12} className="text-gray-600 -mr-0.5" /><ChevronRight size={12} className="text-gray-600 -ml-0.5" />
          </div>
        </div>
        <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white z-10">原图</div>
        <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-violet-500/80 rounded text-[10px] text-white z-10">新图</div>
        <button onClick={onClose} className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg text-xs flex items-center gap-1 z-10">
          <Pencil size={12} />继续编辑
        </button>
      </div>
    </div>
  );
};

// ==================== 工具栏组件 ====================
const Toolbar = ({ activeTool, setActiveTool, brushSize, setBrushSize, brushColor, setBrushColor, onClear, selections, onRemoveSelection }: {
  activeTool: string;
  setActiveTool: (tool: string) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  brushColor: string;
  setBrushColor: (color: string) => void;
  onClear: () => void;
  selections: Selection[];
  onRemoveSelection: (id: string) => void;
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showShapes, setShowShapes] = useState(false);
  
  const isShapeTool = SHAPE_TOOLS.some(s => s.id === activeTool);
  const activeShape = SHAPE_TOOLS.find(s => s.id === activeTool);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* 工具按钮组 */}
      <div className="bg-[#1a1a2e]/90 backdrop-blur-sm rounded-lg p-1.5 flex items-center gap-1 border border-[#2f2f45]">
        {/* 画笔 */}
        <button onClick={() => { setActiveTool('brush'); setShowShapes(false); setShowColorPicker(false); }}
          className={`p-1.5 rounded transition-all ${activeTool === 'brush' ? 'bg-violet-500 text-white' : 'text-[#8e8ea0] hover:bg-[#2f2f45] hover:text-white'}`}
          title="画笔">
          <Brush size={14} />
        </button>
        
        {/* 橡皮 */}
        <button onClick={() => { setActiveTool('eraser'); setShowShapes(false); setShowColorPicker(false); }}
          className={`p-1.5 rounded transition-all ${activeTool === 'eraser' ? 'bg-violet-500 text-white' : 'text-[#8e8ea0] hover:bg-[#2f2f45] hover:text-white'}`}
          title="橡皮">
          <Eraser size={14} />
        </button>
        
        {/* 形状选择器 - 与颜色选择器类似的弹出式 */}
        <div className="relative">
          <button onClick={() => { setShowShapes(!showShapes); setShowColorPicker(false); }}
            className={`p-1.5 rounded transition-all ${isShapeTool ? 'bg-violet-500 text-white' : 'text-[#8e8ea0] hover:bg-[#2f2f45] hover:text-white'}`}
            title="形状">
            {activeShape ? <activeShape.icon size={14} /> : <Square size={14} />}
          </button>
          {showShapes && (
            <div className="absolute top-full right-0 mt-1 bg-[#1a1a2e] border border-[#2f2f45] rounded-lg p-2 z-50 shadow-xl">
              <div className="grid grid-cols-3 gap-1.5 w-[90px]">
                {SHAPE_TOOLS.map(shape => (
                  <button key={shape.id} onClick={() => { setActiveTool(shape.id); setShowShapes(false); setShowColorPicker(false); }}
                    className={`w-6 h-6 rounded flex items-center justify-center transition-all ${activeTool === shape.id ? 'bg-violet-500 text-white scale-110' : 'text-[#8e8ea0] hover:bg-[#2f2f45] hover:text-white'}`}
                    title={shape.label}>
                    <shape.icon size={14} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 清除按钮 */}
        <button onClick={() => { onClear(); setShowShapes(false); setShowColorPicker(false); }} className="p-1.5 text-[#8e8ea0] hover:bg-red-500/20 hover:text-red-400 rounded transition-colors" title="清除">
          <Trash2 size={14} />
        </button>
      </div>

      {/* 画笔大小 */}
      {(activeTool === 'brush' || activeTool === 'eraser') && (
        <div className="bg-[#1a1a2e]/90 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center gap-2 border border-[#2f2f45]">
          <input type="range" min="5" max="80" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-12 h-1 bg-[#2f2f45] rounded appearance-none cursor-pointer accent-violet-500" />
          <span className="text-[10px] text-white w-4">{brushSize}</span>
        </div>
      )}

      {/* 颜色选择器 */}
      {activeTool !== 'eraser' && (
        <div className="relative">
          <button onClick={() => { setShowColorPicker(!showColorPicker); setShowShapes(false); }}
            className="w-6 h-6 rounded border-2 border-[#2f2f45] hover:border-violet-500 transition-colors shadow-sm"
            style={{ backgroundColor: brushColor }} title="颜色" />
          {showColorPicker && (
            <div className="absolute top-full right-0 mt-1 bg-[#1a1a2e] border border-[#2f2f45] rounded-lg p-2 z-50 shadow-xl">
              <div className="grid grid-cols-5 gap-1.5 w-[130px]">
                {PRESET_COLORS.map(color => (
                  <button key={color} onClick={() => { setBrushColor(color); setShowColorPicker(false); }}
                    className={`w-5 h-5 rounded border-2 transition-all ${brushColor === color ? 'border-white scale-110' : 'border-transparent hover:border-white/50'}`}
                    style={{ backgroundColor: color }} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 选区数量 */}
      {selections.length > 0 && (
        <div className="bg-[#1a1a2e]/90 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center gap-1 border border-[#2f2f45]">
          <span className="text-[10px] text-violet-400">{selections.length}个选区</span>
          {selections.slice(-3).map((sel, idx) => (
            <button key={sel.id} onClick={() => onRemoveSelection(sel.id)} 
              className="w-3 h-3 rounded-full relative group" style={{ backgroundColor: sel.color }}>
              <span className="absolute inset-0 flex items-center justify-center text-white text-[8px] opacity-0 group-hover:opacity-100 bg-black/50 rounded-full">×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== 画布编辑器 ====================
const CanvasEditor = ({ imageUrl, activeTool, brushSize, brushColor, selections, onSelectionsChange, onDisplaySizeChange, canvasRef, maskCanvasRef, zoomLevel, onZoomChange }: {
  imageUrl: string | null;
  activeTool: string;
  brushSize: number;
  brushColor: string;
  selections: Selection[];
  onSelectionsChange: (selections: Selection[]) => void;
  onDisplaySizeChange?: (size: { width: number; height: number }) => void;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  maskCanvasRef: React.RefObject<HTMLCanvasElement>;
  zoomLevel: number;
  onZoomChange: (zoom: number) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [baseDisplaySize, setBaseDisplaySize] = useState({ width: 0, height: 0 }); // 基础显示尺寸（100%时）
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null);
  const [draggingSelection, setDraggingSelection] = useState<{ id: string; startX: number; startY: number; origBounds: Selection['bounds'] } | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // 图片内容尺寸固定为基础尺寸（不缩放）
  const contentSize = baseDisplaySize;

  useEffect(() => {
    console.log('[CanvasEditor] useEffect triggered, imageUrl:', imageUrl, 'canvasRef:', !!canvasRef.current, 'maskRef:', !!maskCanvasRef.current, 'containerRef:', !!containerRef.current);
    
    // 如果有图片 URL 但 refs 还没准备好，延迟重试
    if (imageUrl && (!canvasRef.current || !maskCanvasRef.current || !containerRef.current)) {
      console.log('[CanvasEditor] Refs not ready, scheduling retry...');
      const timer = setTimeout(() => {
        // 强制触发重新渲染
        console.log('[CanvasEditor] Retrying image load...');
        if (canvasRef.current && maskCanvasRef.current && containerRef.current) {
          // 手动触发图片加载
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            console.log('[CanvasEditor] Delayed Image loaded:', img.width, 'x', img.height);
            const canvas = canvasRef.current!;
            const maskCanvas = maskCanvasRef.current!;
            const FIXED_WIDTH = 600;
            const FIXED_HEIGHT = 500;
            const scale = Math.min(FIXED_WIDTH / img.width, FIXED_HEIGHT / img.height, 1);
            const baseWidth = Math.floor(img.width * scale);
            const baseHeight = Math.floor(img.height * scale);
            canvas.width = img.width;
            canvas.height = img.height;
            maskCanvas.width = img.width;
            maskCanvas.height = img.height;
            setBaseDisplaySize({ width: baseWidth, height: baseHeight });
            onDisplaySizeChange?.({ width: baseWidth, height: baseHeight });
            const ctx = canvas.getContext('2d')!;
            ctx.drawImage(img, 0, 0);
            const maskCtx = maskCanvas.getContext('2d')!;
            maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
            onSelectionsChange([]);
            onZoomChange(1);
          };
          img.onerror = (e) => console.error('[CanvasEditor] Delayed Image load error:', e);
          img.src = imageUrl;
        }
      }, 100);
      return () => clearTimeout(timer);
    }
    
    if (!imageUrl) {
      console.log('[CanvasEditor] No imageUrl');
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = (e) => {
      console.error('[CanvasEditor] Image load error:', e);
    };
    img.onload = () => {
      console.log('[CanvasEditor] Image loaded:', img.width, 'x', img.height);
      const canvas = canvasRef.current!;
      const maskCanvas = maskCanvasRef.current!;
      
      // 动态获取容器可用尺寸
      const container = containerRef.current;
      const containerWidth = container ? container.clientWidth - 48 : 800;  // 减去 padding
      const containerHeight = container ? container.clientHeight - 48 : 600;
      
      // 计算图片在容器内的最大缩放比例（允许放大）
      const scale = Math.min(containerWidth / img.width, containerHeight / img.height);
      const baseWidth = Math.floor(img.width * scale);
      const baseHeight = Math.floor(img.height * scale);
      
      canvas.width = img.width;
      canvas.height = img.height;
      maskCanvas.width = img.width;
      maskCanvas.height = img.height;
      setBaseDisplaySize({ width: baseWidth, height: baseHeight });
      onDisplaySizeChange?.({ width: baseWidth, height: baseHeight });
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const maskCtx = maskCanvas.getContext('2d')!;
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      onSelectionsChange([]);
      // 重置缩放比例
      onZoomChange(1);
      console.log('[CanvasEditor] Canvas drawn successfully');
    };
    console.log('[CanvasEditor] Loading image from:', imageUrl);
    img.src = imageUrl;
  }, [imageUrl]);

  // 当 selections 变化时重绘
  useEffect(() => {
    redrawSelections(selections);
  }, [selections]);

  // 重绘所有选区
  const redrawSelections = useCallback((sels: Selection[]) => {
    if (!maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d')!;
    ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    
    sels.forEach(sel => {
      const color = sel.color.replace('#', '');
      const r = parseInt(color.slice(0, 2), 16);
      const g = parseInt(color.slice(2, 4), 16);
      const b = parseInt(color.slice(4, 6), 16);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.4)`;
      ctx.strokeStyle = sel.color;
      ctx.lineWidth = 2;
      
      if (sel.type === 'brush' && sel.points) {
        ctx.beginPath();
        sel.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();
      } else if (sel.bounds) {
        const { x, y, width, height } = sel.bounds;
        if (sel.type === 'rect') {
          ctx.fillRect(x, y, width, height);
          ctx.strokeRect(x, y, width, height);
        } else if (sel.type === 'circle') {
          const r = Math.min(width, height) / 2;
          ctx.beginPath();
          ctx.arc(x + width / 2, y + height / 2, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (sel.type === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (sel.type === 'triangle') {
          ctx.beginPath();
          ctx.moveTo(x + width / 2, y);
          ctx.lineTo(x + width, y + height);
          ctx.lineTo(x, y + height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (sel.type === 'polygon') {
          const cx = x + width / 2, cy = y + height / 2;
          const r = Math.min(width, height) / 2;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 2;
            const px = cx + r * Math.cos(angle);
            const py = cy + r * Math.sin(angle);
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    });
  }, []);

  const getCanvasCoords = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = maskCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  }, []);

  // 检查点击是否在某个选区内
  const findSelectionAtPoint = (x: number, y: number): Selection | null => {
    for (let i = selections.length - 1; i >= 0; i--) {
      const sel = selections[i];
      if (sel.bounds) {
        const { x: bx, y: by, width, height } = sel.bounds;
        if (x >= bx && x <= bx + width && y >= by && y <= by + height) {
          return sel;
        }
      }
    }
    return null;
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    
    // 先检查是否点击了现有选区（用于拖动）
    const clickedSelection = findSelectionAtPoint(x, y);
    if (clickedSelection && clickedSelection.bounds) {
      setDraggingSelection({
        id: clickedSelection.id,
        startX: x,
        startY: y,
        origBounds: { ...clickedSelection.bounds },
      });
      return;
    }
    
    if (activeTool === 'brush') {
      setIsDrawing(true);
      lastPointRef.current = { x, y };
    } else if (activeTool === 'eraser') {
      setIsDrawing(true);
      lastPointRef.current = { x, y };
    } else if (SHAPE_TOOLS.some(s => s.id === activeTool)) {
      setShapeStart({ x, y });
      setIsDrawing(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    
    // 处理选区拖动
    if (draggingSelection) {
      const dx = x - draggingSelection.startX;
      const dy = y - draggingSelection.startY;
      const newSelections = selections.map(sel => {
        if (sel.id === draggingSelection.id && draggingSelection.origBounds) {
          return {
            ...sel,
            bounds: {
              ...draggingSelection.origBounds,
              x: draggingSelection.origBounds.x + dx,
              y: draggingSelection.origBounds.y + dy,
            },
          };
        }
        return sel;
      });
      onSelectionsChange(newSelections);
      return;
    }
    
    if (!isDrawing || !maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d')!;
    
    if (activeTool === 'brush' && lastPointRef.current) {
      const color = brushColor.replace('#', '');
      const r = parseInt(color.slice(0, 2), 16);
      const g = parseInt(color.slice(2, 4), 16);
      const b = parseInt(color.slice(4, 6), 16);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      lastPointRef.current = { x, y };
    } else if (activeTool === 'eraser' && lastPointRef.current) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      lastPointRef.current = { x, y };
    } else if (shapeStart && SHAPE_TOOLS.some(s => s.id === activeTool)) {
      // 预览形状
      redrawSelections(selections);
      const width = x - shapeStart.x;
      const height = y - shapeStart.y;
      const color = brushColor.replace('#', '');
      const r = parseInt(color.slice(0, 2), 16);
      const g = parseInt(color.slice(2, 4), 16);
      const b = parseInt(color.slice(4, 6), 16);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      
      const bounds = { x: Math.min(shapeStart.x, x), y: Math.min(shapeStart.y, y), width: Math.abs(width), height: Math.abs(height) };
      
      if (activeTool === 'rect') {
        ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
        ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
      } else if (activeTool === 'circle') {
        const rad = Math.min(bounds.width, bounds.height) / 2;
        ctx.beginPath();
        ctx.arc(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activeTool === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, bounds.width / 2, bounds.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (activeTool === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(bounds.x + bounds.width / 2, bounds.y);
        ctx.lineTo(bounds.x + bounds.width, bounds.y + bounds.height);
        ctx.lineTo(bounds.x, bounds.y + bounds.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (activeTool === 'polygon') {
        const cx = bounds.x + bounds.width / 2, cy = bounds.y + bounds.height / 2;
        const rad = Math.min(bounds.width, bounds.height) / 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = cx + rad * Math.cos(angle);
          const py = cy + rad * Math.sin(angle);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  };

  const stopDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // 结束拖动
    if (draggingSelection) {
      setDraggingSelection(null);
      return;
    }
    
    if (!isDrawing) return;
    const { x, y } = getCanvasCoords(e);
    
    if (shapeStart && SHAPE_TOOLS.some(s => s.id === activeTool)) {
      const bounds = { x: Math.min(shapeStart.x, x), y: Math.min(shapeStart.y, y), width: Math.abs(x - shapeStart.x), height: Math.abs(y - shapeStart.y) };
      if (bounds.width > 5 && bounds.height > 5) {
        const newSel: Selection = { id: Date.now().toString(), type: activeTool as Selection['type'], bounds, color: brushColor };
        onSelectionsChange([...selections, newSel]);
      }
    }
    
    setIsDrawing(false);
    setShapeStart(null);
    lastPointRef.current = null;
  };

  // 计算选区中心点的显示位置
  const getSelectionCenter = (sel: Selection) => {
    if (!sel.bounds || !maskCanvasRef.current) return null;
    const canvas = maskCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / canvas.width;
    const scaleY = rect.height / canvas.height;
    return {
      x: (sel.bounds.x + sel.bounds.width / 2) * scaleX,
      y: (sel.bounds.y + sel.bounds.height / 2) * scaleY,
    };
  };

  if (!imageUrl) return null;

  return (
    <div ref={containerRef} className="flex-1 flex items-center justify-center p-6"
      style={{ 
        background: `linear-gradient(45deg, #1a1a2e 25%, transparent 25%), linear-gradient(-45deg, #1a1a2e 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1a1a2e 75%), linear-gradient(-45deg, transparent 75%, #1a1a2e 75%)`, 
        backgroundSize: '20px 20px', 
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px', 
        backgroundColor: '#12121e',
      }}>
      {/* 图片容器 - 原始尺寸显示 */}
      <div className="relative rounded-xl overflow-hidden" style={{ 
        width: contentSize.width, 
        height: contentSize.height,
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(139, 92, 246, 0.1)',
      }}>
        <canvas ref={canvasRef} className="absolute inset-0" style={{ width: '100%', height: '100%' }} />
        <canvas ref={maskCanvasRef} className="absolute inset-0 cursor-crosshair" style={{ width: '100%', height: '100%' }}
          onMouseDown={startDrawing} onMouseMove={handleMouseMove} onMouseUp={stopDrawing} onMouseLeave={() => { setIsDrawing(false); setDraggingSelection(null); }} />
        {/* 选区删除按钮 */}
        {selections.map((sel, idx) => {
          const center = getSelectionCenter(sel);
          if (!center) return null;
          return (
            <div key={sel.id} className="absolute flex items-center gap-1 z-10" style={{ left: center.x - 20, top: center.y - 10 }}>
              <div className="w-5 h-5 bg-black/50 hover:bg-black/70 rounded cursor-move flex items-center justify-center text-white text-[10px]" title="拖动移动">⊕</div>
              <button onClick={() => onSelectionsChange(selections.filter(s => s.id !== sel.id))} className="w-5 h-5 bg-black/70 hover:bg-red-500 rounded-full flex items-center justify-center text-white text-xs transition-colors" title={`删除选区 ${idx + 1}`}>×</button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==================== 图片网格组件 ====================
const ImageGrid = ({ imageUrls, onPreview, onEdit, onDownload, onRegenerate, regenerating }: {
  imageUrls: string[];
  onPreview: (url: string) => void;
  onEdit: (url: string) => void;
  onDownload?: (url: string) => void;
  onRegenerate?: () => void;
  regenerating?: boolean;
}) => {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 max-w-[400px]">
        {imageUrls.map((url, idx) => (
          <div key={idx} className="relative rounded-xl overflow-hidden group transition-all duration-200 hover:scale-[1.02]">
            <img src={url} alt={`生成图片 ${idx + 1}`} className="w-full aspect-square object-cover cursor-pointer animate-fadeIn opacity-0" 
              style={{ animationDelay: `${idx * 0.1}s` }} onClick={() => onPreview(url)} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            {/* 顶部下载按钮 */}
            <button 
              onClick={(e) => { e.stopPropagation(); onDownload?.(url); }} 
              className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-opacity"
              title="下载"
            >
              <Download size={12} />
            </button>
            {/* 底部按钮 */}
            <div className="absolute bottom-2 left-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={(e) => { e.stopPropagation(); onPreview(url); }} className="flex-1 text-[10px] text-white bg-black/50 hover:bg-black/70 px-2 py-1 rounded flex items-center justify-center gap-1">
                <ZoomIn size={12} />预览
              </button>
              <button onClick={(e) => { e.stopPropagation(); onEdit(url); }} className="flex-1 text-[10px] text-white bg-violet-500/80 hover:bg-violet-600 px-2 py-1 rounded flex items-center justify-center gap-1">
                <Edit3 size={12} />编辑
              </button>
            </div>
          </div>
        ))}
      </div>
      {onRegenerate && (
        <button onClick={onRegenerate} disabled={regenerating}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#8e8ea0] hover:text-white bg-[#1a1a2e] hover:bg-[#2f2f45] border border-[#2f2f45] rounded-lg transition-colors disabled:opacity-50">
          <RefreshCw size={12} className={regenerating ? 'animate-spin' : ''} />
          {regenerating ? '重新生成中...' : '重新生成'}
        </button>
      )}
    </div>
  );
};

// ==================== 主组件 ====================
const CreativeStudio = () => {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingImageUrl, setEditingImageUrl] = useState<string | null>(null);
  const [selections, setSelections] = useState<Selection[]>([]);
  const [activeTool, setActiveTool] = useState('brush');
  const [brushSize, setBrushSize] = useState(30);
  const [brushColor, setBrushColor] = useState('#ff5050');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [beforeImageUrl, setBeforeImageUrl] = useState<string | null>(null);
  const [canvasDisplaySize, setCanvasDisplaySize] = useState({ width: 400, height: 400 });
  const [regeneratingMessageId, setRegeneratingMessageId] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasInitializedFromUrl = useRef(false);  // 追踪是否已处理过 URL 参数

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // 从 URL 参数获取回填信息
  const returnPage = searchParams.get('returnPage');
  const source = searchParams.get('source');
  const isPPTEdit = source === 'ppt' && returnPage;

  // 检查 URL 参数，如果有 image 参数，自动进入编辑模式
  // 使用 useLayoutEffect 确保在 DOM 更新后同步执行
  useLayoutEffect(() => {
    // 只执行一次
    if (hasInitializedFromUrl.current) {
      console.log('[CreativeStudio] Already initialized from URL, skipping');
      return;
    }
    
    // 直接从 window.location 获取参数，更可靠
    const urlParams = new URLSearchParams(window.location.search);
    const imageFromUrl = urlParams.get('image');
    const returnPageParam = urlParams.get('returnPage');
    const sourceParam = urlParams.get('source');
    const isPPT = sourceParam === 'ppt' && returnPageParam;
    
    console.log('[CreativeStudio] useLayoutEffect - URL:', window.location.href);
    console.log('[CreativeStudio] useLayoutEffect - imageFromUrl:', imageFromUrl);
    console.log('[CreativeStudio] useLayoutEffect - isPPT:', isPPT);
    
    if (imageFromUrl) {
      // 标记已处理
      hasInitializedFromUrl.current = true;
      
      // 添加一条系统消息
      const welcomeMessage = isPPT 
        ? `正在编辑 PPT 第 ${returnPageParam} 页。完成后点击"应用到PPT"按钮，图片将自动回填。`
        : '已加载外部图片，请使用工具栏选择要修改的区域，然后描述修改内容。';
      setMessages([{
        id: Date.now().toString(),
        role: 'assistant',
        content: welcomeMessage,
        imageUrls: [imageFromUrl],
      }]);
      
      // 同时设置编辑模式和图片 URL
      setSelections([]);
      setEditingImageUrl(imageFromUrl);
      setEditMode(true);
      
      console.log('[CreativeStudio] Edit mode activated with image:', imageFromUrl);
    }
  }, []); // 只在组件挂载时执行一次

  // 发送编辑结果到 PPT 页面
  const sendToPPT = (newImageUrl: string) => {
    if (!isPPTEdit || !returnPage) return;
    
    const channel = new BroadcastChannel(PPT_EDIT_CHANNEL);
    channel.postMessage({
      type: 'UPDATE_SLIDE',
      page: parseInt(returnPage),
      newUrl: newImageUrl,
    });
    channel.close();
    
    // 显示成功提示
    alert(`已将编辑结果应用到 PPT 第 ${returnPage} 页！\n\n请切换回 PPT 页面查看更新。`);
  };

  const enterEditMode = (imageUrl: string) => { setEditingImageUrl(imageUrl); setEditMode(true); setSelections([]); };
  const exitEditMode = () => { setEditMode(false); setEditingImageUrl(null); setSelections([]); };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('图片大小不能超过 10MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setUploadedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  // 拖拽上传处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processImageFile(files[0]);
    }
  };

  const getMaskDataUrl = () => {
    if (!maskCanvasRef.current || !canvasRef.current) return null;
    const maskCanvas = maskCanvasRef.current;
    const originalCanvas = canvasRef.current;
    const ctx = maskCanvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
    
    // 检查是否有涂画内容
    let hasContent = false;
    for (let i = 3; i < imageData.data.length; i += 4) {
      if (imageData.data[i] > 0) { hasContent = true; break; }
    }
    if (!hasContent) return null;
    
    // Step 1: 创建基础 mask（黑白图）
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = maskCanvas.width;
    baseCanvas.height = maskCanvas.height;
    const baseCtx = baseCanvas.getContext('2d')!;
    const baseMaskData = baseCtx.createImageData(maskCanvas.width, maskCanvas.height);
    
    for (let i = 0; i < imageData.data.length; i += 4) {
      const hasColor = imageData.data[i + 3] > 0;
      baseMaskData.data[i] = hasColor ? 255 : 0;
      baseMaskData.data[i + 1] = hasColor ? 255 : 0;
      baseMaskData.data[i + 2] = hasColor ? 255 : 0;
      baseMaskData.data[i + 3] = 255;
    }
    baseCtx.putImageData(baseMaskData, 0, 0);
    
    // Step 2: 膨胀 mask 区域（向外扩展约 15px）
    const dilatedCanvas = document.createElement('canvas');
    dilatedCanvas.width = maskCanvas.width;
    dilatedCanvas.height = maskCanvas.height;
    const dilatedCtx = dilatedCanvas.getContext('2d')!;
    
    // 使用多次绘制实现膨胀效果
    const dilateRadius = 15;
    dilatedCtx.fillStyle = '#000000';
    dilatedCtx.fillRect(0, 0, dilatedCanvas.width, dilatedCanvas.height);
    
    // 用白色描边实现膨胀
    dilatedCtx.globalCompositeOperation = 'source-over';
    dilatedCtx.strokeStyle = '#ffffff';
    dilatedCtx.lineWidth = dilateRadius * 2;
    dilatedCtx.lineCap = 'round';
    dilatedCtx.lineJoin = 'round';
    
    // 追踪白色区域的边缘并膨胀
    dilatedCtx.drawImage(baseCanvas, 0, 0);
    
    // 使用阴影效果实现快速膨胀
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = maskCanvas.width;
    shadowCanvas.height = maskCanvas.height;
    const shadowCtx = shadowCanvas.getContext('2d')!;
    shadowCtx.shadowColor = '#ffffff';
    shadowCtx.shadowBlur = dilateRadius;
    shadowCtx.shadowOffsetX = 0;
    shadowCtx.shadowOffsetY = 0;
    // 绘制多次增强膨胀效果
    for (let i = 0; i < 3; i++) {
      shadowCtx.drawImage(baseCanvas, 0, 0);
    }
    
    // 合并膨胀结果
    dilatedCtx.drawImage(shadowCanvas, 0, 0);
    
    // Step 3: 边缘羽化（使用 CSS filter blur）
    const featherCanvas = document.createElement('canvas');
    featherCanvas.width = maskCanvas.width;
    featherCanvas.height = maskCanvas.height;
    const featherCtx = featherCanvas.getContext('2d')!;
    
    // 应用模糊滤镜实现羽化效果
    featherCtx.filter = 'blur(8px)';
    featherCtx.drawImage(dilatedCanvas, 0, 0);
    featherCtx.filter = 'none';
    
    // 增强对比度，让中心区域更白
    featherCtx.globalCompositeOperation = 'overlay';
    featherCtx.drawImage(baseCanvas, 0, 0);
    featherCtx.globalCompositeOperation = 'source-over';
    
    // Step 4: 缩放到原图尺寸
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = originalCanvas.width;
    exportCanvas.height = originalCanvas.height;
    const exportCtx = exportCanvas.getContext('2d')!;
    
    if (maskCanvas.width !== originalCanvas.width || maskCanvas.height !== originalCanvas.height) {
      exportCtx.drawImage(featherCanvas, 0, 0, originalCanvas.width, originalCanvas.height);
    } else {
      exportCtx.drawImage(featherCanvas, 0, 0);
    }
    
    console.log(`[Mask] 原图: ${originalCanvas.width}x${originalCanvas.height}, Mask: ${maskCanvas.width}x${maskCanvas.height}, 膨胀: ${dilateRadius}px, 羽化: 8px`);
    return exportCanvas.toDataURL('image/png');
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    // 移除加载中的消息
    setMessages(prev => prev.filter(m => !m.loading));
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    // 创建新的 AbortController
    abortControllerRef.current = new AbortController();
    
    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input.trim(), uploadedImageUrl: uploadedImage || undefined };
    setUploadedImage(null);
    const loadingMessage: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: '', loading: true };
    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInput('');
    setLoading(true);

    try {
      const historyForApi = messages.filter(m => !m.loading).map(m => ({ role: m.role, content: m.content, image_url: m.imageUrls?.[0] || m.uploadedImageUrl || null }));
      const maskDataUrl = getMaskDataUrl();

      if (editMode && editingImageUrl && maskDataUrl) {
        const editPreview = await generateEditPreview(editingImageUrl, maskDataUrl);
        setMessages(prev => { const updated = [...prev]; const idx = updated.findIndex(m => m.id === userMessage.id); if (idx !== -1) updated[idx] = { ...updated[idx], editPreviewUrl: editPreview }; return updated; });
        const response = await api.post('/chat-image/generate', { message: input.trim(), image_url: editingImageUrl, mask_base64: maskDataUrl.split(',')[1], history: historyForApi });
        const newImageUrl = response.data.image_url ? `http://localhost:8001${response.data.image_url}` : undefined;
        setMessages(prev => prev.slice(0, -1).concat({ id: (Date.now() + 2).toString(), role: 'assistant', content: response.data.message, imageUrls: newImageUrl ? [newImageUrl] : [] }));
        if (newImageUrl) { setBeforeImageUrl(editingImageUrl); setEditingImageUrl(newImageUrl); setSelections([]); setCompareMode(true); }
      } else if (userMessage.uploadedImageUrl) {
        const response = await api.post('/chat-image/generate-multiple', { message: input.trim(), image_url: userMessage.uploadedImageUrl, history: historyForApi });
        const imageUrls = (response.data.image_urls || []).map((url: string) => url.startsWith('http') ? url : `http://localhost:8001${url}`);
        setMessages(prev => prev.slice(0, -1).concat({ id: (Date.now() + 2).toString(), role: 'assistant', content: response.data.message || `根据您上传的图片生成了 ${imageUrls.length} 张图片`, imageUrls }));
      } else {
        const response = await api.post('/chat-image/generate-multiple', { message: input.trim(), history: historyForApi });
        const imageUrls = (response.data.image_urls || []).map((url: string) => url.startsWith('http') ? url : `http://localhost:8001${url}`);
        setMessages(prev => prev.slice(0, -1).concat({ id: (Date.now() + 2).toString(), role: 'assistant', content: response.data.message || `为您生成了 ${imageUrls.length} 张图片`, imageUrls }));
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message === 'canceled') {
        console.log('Generate cancelled by user');
        // 不添加错误消息，因为是用户主动取消
      } else {
        console.error('Generate error:', error);
        setMessages(prev => prev.slice(0, -1).concat({ id: (Date.now() + 2).toString(), role: 'assistant', content: '抱歉，生成失败了，请重试。' }));
      }
    } finally { 
      setLoading(false); 
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };

  const handleClearMask = () => {
    if (maskCanvasRef.current) { maskCanvasRef.current.getContext('2d')!.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height); }
    setSelections([]);
  };

  const handleRemoveSelection = (id: string) => {
    const newSelections = selections.filter(s => s.id !== id);
    setSelections(newSelections);
  };

  const handleRegenerate = async (messageId: string, userPrompt: string, uploadedImageUrl?: string) => {
    if (loading || regeneratingMessageId) return;
    setRegeneratingMessageId(messageId);
    try {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, loading: true, imageUrls: [] } : m));
      const historyForApi = messages.filter(m => !m.loading && m.id !== messageId).map(m => ({ role: m.role, content: m.content, image_url: m.imageUrls?.[0] || m.uploadedImageUrl || null }));
      const response = await api.post('/chat-image/generate-multiple', { message: userPrompt, image_url: uploadedImageUrl || undefined, history: historyForApi });
      const imageUrls = (response.data.image_urls || []).map((url: string) => url.startsWith('http') ? url : `http://localhost:8001${url}`);
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, loading: false, imageUrls, content: response.data.message || '已重新生成' } : m));
    } catch (error) {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, loading: false, content: '重新生成失败，请重试' } : m));
    } finally { setRegeneratingMessageId(null); }
  };

  const handleDownload = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `ai_image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) { console.error('Download error:', error); }
  };

  // 10 个场景示例 - 模板格式：目标、尺寸、色彩、风格
  const suggestedPrompts = [
    { 
      icon: '🎨', 
      label: '产品Logo', 
      prompt: '【目标】科技公司品牌Logo设计\n【尺寸】1024x1024正方形\n【色彩】蓝紫渐变 #6366f1 → #8b5cf6\n【风格】简约现代、扁平化、科技感' 
    },
    { 
      icon: '📱', 
      label: '社交海报', 
      prompt: '【目标】新品发布会宣传海报\n【尺寸】1080x1920竖版\n【色彩】深蓝背景 #0f172a，金色点缀 #fbbf24\n【风格】科技感、高端商务、光效粒子' 
    },
    { 
      icon: '🎬', 
      label: '视频分镜', 
      prompt: '【目标】短视频故事分镜脚本配图\n【尺寸】1920x1080横版\n【色彩】暖色调、米黄 #fef3c7\n【风格】插画风格、温馨家庭、治愈系' 
    },
    { 
      icon: '📊', 
      label: '数据图表', 
      prompt: '【目标】商务数据报告背景图\n【尺寸】1920x1080横版\n【色彩】深灰 #1f2937，蓝色数据 #3b82f6\n【风格】简洁商务、科技感、数据可视化' 
    },
    { 
      icon: '🖼️', 
      label: '文字绘境',
      prompt: '【目标】技术博客文章插图\n【尺寸】1200x630 OG比例\n【色彩】清新绿 #10b981，白色背景\n【风格】扁平插画、简约清新、2.5D' 
    },
    { 
      icon: '🎭', 
      label: '活动海报', 
      prompt: '【目标】音乐节活动宣传海报\n【尺寸】1080x1920竖版\n【色彩】霓虹渐变 #ec4899 → #8b5cf6 → #06b6d4\n【风格】赛博朋克、霓虹灯效、潮流炫酷' 
    },
    { 
      icon: '🏷️', 
      label: '电商Banner', 
      prompt: '【目标】双十一促销活动Banner\n【尺寸】750x300横版\n【色彩】中国红 #dc2626，金色 #f59e0b\n【风格】喜庆热闘、电商促销、爆炸贴效果' 
    },
    { 
      icon: '📖', 
      label: '书籍封面', 
      prompt: '【目标】科幻小说封面设计\n【尺寸】1400x2100竖版\n【色彩】深空黑 #030712，星云紫 #7c3aed\n【风格】神秘太空、星际科幻、电影质感' 
    },
    { 
      icon: '🎮', 
      label: '游戏UI', 
      prompt: '【目标】RPG游戏主界面背景\n【尺寸】1920x1080横版\n【色彩】魔法紫 #6d28d9，金色 #eab308\n【风格】奇幻冒险、魔法森林、游戏原画' 
    },
    { 
      icon: '✨', 
      label: '自由创作', 
      prompt: '【目标】概念艺术创作\n【尺寸】1920x1080横版\n【色彩】赛博霓虹 #f472b6、#22d3ee、#a855f7\n【风格】赛博朋克、未来城市夜景、雨夜氛围' 
    },
  ];
  const hasMask = getMaskDataUrl() !== null;

  // 编辑模式
  if (editMode) {
    return (
      <AppLayout fullWidth>
        <div className="h-full bg-[#0a0a14] flex overflow-hidden rounded-xl">
          <div className="w-[360px] min-w-[360px] max-w-[360px] flex flex-col border-r border-[#1f1f35] flex-shrink-0">
            <div className="h-12 px-4 flex items-center justify-between border-b border-[#1f1f35]">
              <div className="flex items-center gap-2">
                <button onClick={exitEditMode} className="p-1.5 text-[#8e8ea0] hover:text-white hover:bg-[#1f1f35] rounded-lg"><ArrowLeft size={16} /></button>
                <span className="text-white font-medium text-sm">对话</span>
              </div>
              {hasMask && <span className="text-[10px] text-violet-400 bg-violet-500/20 px-2 py-0.5 rounded">✓ 已选区域</span>}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.map((message) => (
                <div key={message.id} className="text-sm">
                  {message.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-[90%] bg-gradient-to-r from-violet-500 to-purple-600 rounded-xl px-3 py-2">
                        {message.editPreviewUrl && <img src={message.editPreviewUrl} alt="编辑预览" className="w-28 h-28 object-cover rounded-lg mb-2 cursor-pointer hover:opacity-80 border border-violet-500/30" onClick={() => setPreviewImage(message.editPreviewUrl!)} />}
                        {message.uploadedImageUrl && !message.editPreviewUrl && <img src={message.uploadedImageUrl} alt="上传的图片" className="w-24 h-24 object-cover rounded-lg mb-2 cursor-pointer hover:opacity-80" onClick={() => setPreviewImage(message.uploadedImageUrl!)} />}
                        <p className="text-white">{message.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <img src="/logo.png" alt="星星" className="w-6 h-6 rounded-lg shadow-lg shadow-violet-500/20 flex-shrink-0 object-cover" />
                      <div className="flex-1">
                        {message.loading ? (
                          <div className="flex items-center gap-1 py-2"><Loader2 size={12} className="animate-spin text-violet-400" /><span className="text-[#8e8ea0]">生成中...</span></div>
                        ) : (
                          <>
                            {message.content && <p className="text-[#ececf1] mb-2">{message.content}</p>}
                            {message.imageUrls && message.imageUrls.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 max-w-[240px]">
                                {message.imageUrls.map((url, idx) => (
                                  <img key={idx} src={url} alt={`图片${idx + 1}`} className={`w-full aspect-square object-cover rounded-lg cursor-pointer hover:ring-2 hover:ring-violet-500 transition-all ${editingImageUrl === url ? 'ring-2 ring-violet-500' : ''}`} onClick={() => enterEditMode(url)} />
                                ))}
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
            <div className="p-3 border-t border-[#1f1f35]">
              <div className="relative bg-[#1a1a2e] rounded-xl">
                <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="描述要修改的内容..." className="w-full px-3 py-2.5 bg-transparent text-[#ececf1] placeholder-[#8e8ea0] focus:outline-none resize-none text-xs min-h-[60px]" disabled={loading} />
                <button onClick={handleSend} disabled={!input.trim() || loading || !hasMask} className={`absolute right-2 bottom-2 p-1.5 rounded-lg transition-all ${input.trim() && !loading && hasMask ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white' : 'bg-[#2f2f45] text-[#666] cursor-not-allowed'}`}>
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <ArrowUp size={14} />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex-1 flex flex-col bg-[#0d0d1a] overflow-hidden" style={{ minWidth: 0 }}>
            <div className="h-12 px-4 flex items-center justify-between border-b border-[#1f1f35] flex-shrink-0">
              <span className="text-white font-medium text-sm">编辑画布</span>
              <Toolbar activeTool={activeTool} setActiveTool={setActiveTool} brushSize={brushSize} setBrushSize={setBrushSize} brushColor={brushColor} setBrushColor={setBrushColor} onClear={handleClearMask} selections={selections} onRemoveSelection={handleRemoveSelection} />
            </div>
            {compareMode && beforeImageUrl && editingImageUrl ? (
              <ImageCompareSlider beforeImage={beforeImageUrl} afterImage={editingImageUrl} displaySize={canvasDisplaySize} onClose={() => setCompareMode(false)} />
            ) : (
              <CanvasEditor imageUrl={editingImageUrl} activeTool={activeTool} brushSize={brushSize} brushColor={brushColor} selections={selections} onSelectionsChange={setSelections} onDisplaySizeChange={setCanvasDisplaySize} canvasRef={canvasRef} maskCanvasRef={maskCanvasRef} zoomLevel={zoomLevel} onZoomChange={setZoomLevel} />
            )}
              <div className="h-10 px-4 flex items-center justify-between border-t border-[#1f1f35]">
              <span className="text-xs text-[#8e8ea0]">{compareMode ? '对比模式：拖动滑块查看差异' : (hasMask ? `✓ 已选择 ${selections.length} 个区域` : '用画笔或形状工具选择要修改的区域')}</span>
              <div className="flex items-center gap-3">
                {beforeImageUrl && !compareMode && <button onClick={() => setCompareMode(true)} className="px-3 py-1 text-xs text-violet-400 hover:text-white border border-violet-500/50 rounded-lg hover:bg-violet-500/20 flex items-center gap-1"><GitCompare size={12} />对比</button>}
                {/* 应用到 PPT 按钮 - 仅在从 PPT 跳转时显示 */}
                {isPPTEdit && editingImageUrl && (
                  <button 
                    onClick={() => sendToPPT(editingImageUrl)} 
                    className="px-3 py-1 text-xs text-white bg-gradient-to-r from-emerald-500 to-green-600 rounded-lg hover:shadow-lg hover:shadow-emerald-500/30 flex items-center gap-1"
                    title={`将当前图片应用到 PPT 第 ${returnPage} 页`}
                  >
                    <Check size={12} />
                    应用到PPT (第{returnPage}页)
                  </button>
                )}
                <button onClick={() => editingImageUrl && handleDownload(editingImageUrl)} className="px-3 py-1 text-xs text-[#8e8ea0] hover:text-white border border-[#2f2f45] rounded-lg hover:bg-[#1f1f35]">下载图片</button>
              </div>
            </div>
          </div>
        </div>
        {previewImage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setPreviewImage(null)}>
            <div className="relative max-w-[90vw] max-h-[90vh]">
              <img src={previewImage} alt="Preview" className="max-w-full max-h-[90vh] rounded-lg" onClick={(e) => e.stopPropagation()} />
              <button onClick={() => setPreviewImage(null)} className="absolute -top-3 -right-3 p-2 bg-white/20 hover:bg-white/30 rounded-full text-white"><X size={20} /></button>
            </div>
          </div>
        )}
      </AppLayout>
    );
  }

  // 默认对话模式
  return (
    <>
      <AppLayout fullWidth>
        <div 
          className={`h-full bg-[#0a0a14] flex flex-col overflow-hidden rounded-xl relative ${isDragging ? 'ring-2 ring-violet-500 ring-inset' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* 拖拽上传遮罩层 */}
          {isDragging && (
            <div className="absolute inset-0 z-50 bg-violet-500/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
              <div className="bg-[#1a1a2e] border-2 border-dashed border-violet-500 rounded-2xl p-8 text-center">
                <ImageIcon size={48} className="mx-auto mb-4 text-violet-400" />
                <p className="text-white text-lg font-medium">松开鼠标上传图片</p>
                <p className="text-[#8e8ea0] text-sm mt-2">支持 JPG、PNG、GIF 等格式</p>
              </div>
            </div>
          )}
            <div className="h-14 px-6 flex items-center justify-between border-b border-[#1f1f35] flex-shrink-0">
            <div className="flex items-center gap-4">
              <img src="/logo.png" alt="Logo" className="w-8 h-8 rounded-xl shadow-lg shadow-violet-500/30 object-cover" />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h1 className="text-white font-semibold text-base">图解空间</h1>
                  <div className="hidden md:flex items-center gap-1">
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-violet-500/20 text-violet-300">文生图</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-blue-500/20 text-blue-300">图生图</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-pink-500/20 text-pink-300">精修</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-amber-500/20 text-amber-300">重绘</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-emerald-500/20 text-emerald-300">超清</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-indigo-500/20 text-indigo-300">抠图</span>
                  </div>
                </div>
                <p className="hidden md:block text-[10px] text-[#8e8ea0] italic">思想有形，创意无界 —— 懂你所想的图片创作智能体</p>
              </div>
            </div>
            {messages.length > 0 && <button onClick={() => setMessages([])} className="p-2 text-[#8e8ea0] hover:text-red-400 hover:bg-red-500/10 rounded-lg" title="清空对话"><RotateCcw size={16} /></button>}
          </div>
          <div className="flex-1 overflow-y-auto">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8">
                <img src="/logo.png" alt="星星" className="w-24 h-24 mb-6 rounded-3xl shadow-xl object-cover" />
                <h2 className="text-2xl font-bold text-white mb-2">开始创作</h2>
                <p className="text-[#8e8ea0] mb-8 text-center max-w-md">选择一个场景，或者直接描述您想要的图片，AI 将为您生成精美作品</p>
                
                {/* 场景示例 - 横向滚动 */}
                <div className="w-full max-w-4xl relative">
                  {/* 左侧渐变遮罩 */}
                  <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-[#0a0a14] to-transparent z-10 pointer-events-none" />
                  {/* 右侧渐变遮罩 */}
                  <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-[#0a0a14] to-transparent z-10 pointer-events-none" />
                  
                  {/* 滚动容器 */}
                  <div className="overflow-x-auto scrollbar-hide py-2 px-4">
                    <div className="flex gap-3 w-max animate-marquee hover:pause">
                      {[...suggestedPrompts, ...suggestedPrompts].map((item, idx) => (
                        <button 
                          key={idx} 
                          onClick={() => setInput(item.prompt)} 
                          className="flex-shrink-0 flex items-center gap-3 px-5 py-3.5 rounded-xl border border-[#2f2f45] hover:bg-[#1a1a2e] hover:border-violet-500/50 hover:scale-105 transition-all duration-200 group"
                        >
                          <span className="text-2xl">{item.icon}</span>
                          <div className="text-left">
                            <p className="text-sm font-medium text-white group-hover:text-violet-300">{item.label}</p>
                            <p className="text-xs text-[#8e8ea0] max-w-[160px] truncate">{item.prompt}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto p-6 space-y-6">
                {messages.map((message) => (
                  <div key={message.id}>
                    {message.role === 'user' ? (
                      <div className="flex justify-end">
                        <div className="max-w-[70%] bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl px-5 py-3">
                          {message.uploadedImageUrl && (
                            <div className="relative group w-32 h-32 mb-2 rounded-lg overflow-hidden">
                              <img src={message.uploadedImageUrl} alt="上传的图片" className="w-full h-full object-cover cursor-pointer" onClick={() => setPreviewImage(message.uploadedImageUrl!)} />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button onClick={(e) => { e.stopPropagation(); setPreviewImage(message.uploadedImageUrl!); }} className="p-1.5 bg-black/50 hover:bg-black/70 rounded text-white"><ZoomIn size={14} /></button>
                                <button onClick={(e) => { e.stopPropagation(); enterEditMode(message.uploadedImageUrl!); }} className="p-1.5 bg-violet-500/80 hover:bg-violet-600 rounded text-white"><Edit3 size={14} /></button>
                              </div>
                            </div>
                          )}
                          <p className="text-white">{message.content}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-4">
                        <img src="/logo.png" alt="星星" className="w-10 h-10 rounded-xl shadow-lg shadow-violet-500/20 flex-shrink-0 object-cover" />
                        <div className="flex-1">
                          {message.loading ? (
                            <div className="space-y-3">
                              <p className="text-[#8e8ea0] text-sm">正在生成图片...</p>
                              <div className="grid grid-cols-2 gap-3 max-w-[400px]">
                                {[0, 1, 2, 3].map((idx) => (
                                  <div key={idx} className="aspect-square rounded-xl overflow-hidden relative" style={{ animationDelay: `${idx * 0.2}s` }}>
                                    <div className="absolute inset-0 bg-gradient-to-br from-[#1f1f35] via-[#2a2a45] to-[#1f1f35] animate-pulse" />
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" style={{ animation: `shimmer 2s infinite ${idx * 0.3}s` }} />
                                    <div className="absolute bottom-2 right-2 w-5 h-5 bg-black/40 rounded-full flex items-center justify-center text-[10px] text-white/60">{idx + 1}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <>
                              {message.content && <p className="text-[#ececf1] mb-4">{message.content}</p>}
                              {message.imageUrls && message.imageUrls.length > 0 && (
                                <ImageGrid imageUrls={message.imageUrls} onPreview={setPreviewImage} onEdit={enterEditMode} onDownload={handleDownload}
                                  onRegenerate={() => { const msgIndex = messages.findIndex(m => m.id === message.id); const userMsg = msgIndex > 0 ? messages[msgIndex - 1] : null; if (userMsg && userMsg.role === 'user') handleRegenerate(message.id, userMsg.content, userMsg.uploadedImageUrl); }}
                                  regenerating={regeneratingMessageId === message.id} />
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
          <div className="p-6 border-t border-[#1f1f35] flex-shrink-0">
            <div className="max-w-4xl mx-auto">
              {uploadedImage && (
                <div className="mb-3 flex items-start gap-3">
                  <div className="relative group">
                    <img src={uploadedImage} alt="待编辑图片" className="w-20 h-20 object-cover rounded-lg border border-[#2f2f45] cursor-pointer" onClick={() => setPreviewImage(uploadedImage)} />
                    <button onClick={() => setUploadedImage(null)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 z-10"><X size={12} /></button>
                    {/* 悬停显示编辑按钮 */}
                    <div className="absolute inset-0 bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button onClick={(e) => { e.stopPropagation(); setPreviewImage(uploadedImage); }} className="p-1.5 bg-black/50 hover:bg-black/70 rounded text-white" title="预览"><ZoomIn size={12} /></button>
                      <button onClick={(e) => { e.stopPropagation(); enterEditMode(uploadedImage); }} className="p-1.5 bg-violet-500 hover:bg-violet-600 rounded text-white" title="编辑"><Edit3 size={12} /></button>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-[#8e8ea0]">已选择图片</p>
                    <p className="text-xs text-[#666] mt-1">• 输入描述直接生成变体</p>
                    <p className="text-xs text-[#666]">• 或点击图片进入<button onClick={() => enterEditMode(uploadedImage)} className="text-violet-400 hover:text-violet-300 underline ml-1">编辑模式</button></p>
                  </div>
                </div>
              )}
              <div className="relative bg-[#1a1a2e] rounded-2xl border border-[#2f2f45] focus-within:border-violet-500/50 transition-colors">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} disabled={loading} className={`absolute left-3 top-3 p-2 rounded-lg hover:bg-[#2f2f45] disabled:opacity-50 ${uploadedImage ? 'text-violet-400' : 'text-[#8e8ea0] hover:text-white'}`} title="上传图片"><ImageIcon size={18} /></button>
                <textarea 
                  value={input} 
                  onChange={(e) => setInput(e.target.value)} 
                  onKeyDown={handleKeyDown} 
                  placeholder={uploadedImage ? "描述如何修改这张图片..." : "请描述您想要生成什么样的图片，如场景、尺寸、风格、色彩等。描述越详细，生成的图片越精美。"} 
                  className="w-full pl-14 pr-14 py-4 bg-transparent text-[#ececf1] placeholder-[#8e8ea0]/60 focus:outline-none resize-none min-h-[80px] text-sm leading-relaxed" 
                  disabled={loading}
                  rows={3}
                />
                <button onClick={handleSend} disabled={!input.trim() || loading} className={`absolute right-3 bottom-3 p-2.5 rounded-xl transition-all ${input.trim() && !loading ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30' : 'bg-[#2f2f45] text-[#666] cursor-not-allowed'}`}>
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={18} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-[90vw] max-h-[90vh]">
            <img src={previewImage} alt="Preview" className="max-w-full max-h-[90vh] rounded-lg" onClick={(e) => e.stopPropagation()} />
            <button onClick={() => setPreviewImage(null)} className="absolute -top-3 -right-3 p-2 bg-white/20 hover:bg-white/30 rounded-full text-white"><X size={20} /></button>
          </div>
        </div>
      )}
    </>
  );
};

export default CreativeStudio;
