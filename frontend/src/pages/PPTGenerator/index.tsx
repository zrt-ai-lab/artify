import { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import PPTInputStep from './PPTInputStep';
import PPTOutlineStep from './PPTOutlineStep';
import PPTStyleStep from './PPTStyleStep';
import PPTResultStep from './PPTResultStep';

// 幻灯片上下文
export interface SlideContext {
  chapter?: string;
  prev_page?: string;
  next_page?: string;
}

// 幻灯片类型
export interface SlideContent {
  page: number;
  type: 'cover' | 'toc' | 'content' | 'image' | 'quote' | 'ending' | 'section';
  title: string;
  subtitle?: string;
  points?: string[];
  items?: string[];
  quote?: string;
  notes?: string;
  context?: SlideContext;
  prompt_preview?: string;
}

// PPT 元信息
export interface PPTMeta {
  original_content: string;
  language: string;
  total_pages: number;
  style_type?: string;
  style_id?: string;
  style_description?: string;
}

// PPT 大纲
export interface PPTOutline {
  title: string;
  slides: SlideContent[];
  meta?: PPTMeta;
}

// 生成的幻灯片
export interface GeneratedSlide {
  page: number;
  url: string;
}

// PPT 风格
export interface PPTStyleInfo {
  id: string;
  name: string;
  description: string;
  category?: string;
}

// 风格选择类型
export interface StyleSelection {
  type: 'builtin' | 'template';
  styleId: string;
  templateUrl?: string;
  templateName?: string;
}

const steps = [
  { id: 1, name: '输入内容' },
  { id: 2, name: '编辑大纲' },
  { id: 3, name: '选择风格' },
  { id: 4, name: '生成结果' },
];

const PPTGenerator = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [content, setContent] = useState('');
  const [pageCount, setPageCount] = useState(10);
  const [outline, setOutline] = useState<PPTOutline | null>(null);
  const [styleSelection, setStyleSelection] = useState<StyleSelection>({
    type: 'builtin',
    styleId: 'business_blue'
  });
  const [extraRequirements, setExtraRequirements] = useState('');
  const [generatedSlides, setGeneratedSlides] = useState<GeneratedSlide[]>([]);

  // 步骤1完成 -> 步骤2
  const handleParsed = (parsedOutline: PPTOutline) => {
    setOutline(parsedOutline);
    setCurrentStep(2);
  };

  // 步骤2完成 -> 步骤3
  const handleOutlineConfirmed = (confirmedOutline: PPTOutline) => {
    setOutline(confirmedOutline);
    setCurrentStep(3);
  };

  // 步骤3完成 -> 步骤4
  const handleStyleSelected = (selection: StyleSelection, extra: string) => {
    setStyleSelection(selection);
    setExtraRequirements(extra);
    setGeneratedSlides([]); // 清空之前的结果
    setCurrentStep(4);
  };

  // 生成完成
  const handleGenerated = (slides: GeneratedSlide[]) => {
    setGeneratedSlides(slides);
  };

  // 返回上一步
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // 重新开始
  const handleReset = () => {
    setCurrentStep(1);
    setContent('');
    setPageCount(10);
    setOutline(null);
    setStyleSelection({ type: 'builtin', styleId: 'business_blue' });
    setExtraRequirements('');
    setGeneratedSlides([]);
  };

  return (
    <AppLayout fullWidth>
      <div className="h-full flex flex-col">
        {/* 步骤指示器 - 固定在顶部 */}
        <div className="flex-shrink-0 py-4 border-b border-white/5">
          <div className="flex items-center justify-center gap-2">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                  currentStep === step.id 
                    ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white' 
                    : currentStep > step.id 
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-white/5 text-gray-500'
                }`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                    currentStep === step.id 
                      ? 'bg-white/20' 
                      : currentStep > step.id 
                        ? 'bg-green-500/30'
                        : 'bg-white/10'
                  }`}>
                    {currentStep > step.id ? '✓' : step.id}
                  </span>
                  <span className="text-sm font-medium">{step.name}</span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-8 h-0.5 mx-2 ${
                    currentStep > step.id ? 'bg-green-500' : 'bg-white/10'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 步骤内容 - 全宽平铺，不允许外层滚动 */}
        <div className="flex-1 overflow-hidden py-4 px-6">
          {currentStep === 1 && (
            <PPTInputStep
              content={content}
              setContent={setContent}
              pageCount={pageCount}
              setPageCount={setPageCount}
              onParsed={handleParsed}
            />
          )}

          {currentStep === 2 && outline && (
            <PPTOutlineStep
              outline={outline}
              onConfirm={handleOutlineConfirmed}
              onBack={handleBack}
            />
          )}

          {currentStep === 3 && (
            <PPTStyleStep
              styleSelection={styleSelection}
              extraRequirements={extraRequirements}
              onSelect={handleStyleSelected}
              onBack={handleBack}
            />
          )}

          {currentStep === 4 && outline && (
            <PPTResultStep
              outline={outline}
              styleSelection={styleSelection}
              extraRequirements={extraRequirements}
              generatedSlides={generatedSlides}
              onGenerated={handleGenerated}
              onBack={handleBack}
              onReset={handleReset}
            />
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default PPTGenerator;
