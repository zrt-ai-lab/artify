import { useState } from 'react';
import { newsApi } from '@/services/api';
import { NewsItem, GeneratedImage } from '@/types';
import AppLayout from '@/components/layout/AppLayout';
import StepIndicator from '@/components/workflow/StepIndicator';
import TextInputStep from '@/components/workflow/TextInputStep';
import NewsConfirmStep from '@/components/workflow/NewsConfirmStep';
import TemplateSelectStep from '@/components/workflow/TemplateSelectStep';
import GenerateResultStep from '@/components/workflow/GenerateResultStep';

const STEPS = ['输入文本', '确认新闻', '选择模板', '生成下载'];

const Home = () => {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Data State
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  
  // 保存上次的生成配置，用于"直接重新生成"
  const [lastConfig, setLastConfig] = useState<{
    templateId: string;
    textRatio: number;
    overviewStyle: string;
  } | null>(null);

  const handleParse = async (text: string) => {
    setLoading(true);
    try {
      const data = await newsApi.parseText(text);
      setNewsList(data.news_list);
      setStep(1);
    } catch (error) {
      console.error('Parse error:', error);
      alert('解析失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmNews = () => {
    setStep(2);
  };

  // 返回上一步
  const handlePrevStep = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  // 选择模板后生成（模板可选，文字比例可调，总览图风格可选）
  const handleSelectTemplateAndGenerate = async (template: { id: string } | null, textRatio: number, overviewStyle: string) => {
    await handleGenerate(template?.id || 'no_template', textRatio, overviewStyle);
  };

  const handleGenerate = async (templateId: string, textRatio: number = 20, overviewStyle: string = 'dashboard') => {
    setLoading(true);
    try {
      console.log('[Home] Generating with template:', templateId, 'textRatio:', textRatio, 'overviewStyle:', overviewStyle);
      
      // 保存本次配置
      setLastConfig({ templateId, textRatio, overviewStyle });
      
      const data = await newsApi.generateImages(newsList, templateId, textRatio, overviewStyle);
      console.log('[Home] Generate response:', data);
      
      if (data.images && data.images.length > 0) {
        setGeneratedImages(data.images);
        setStep(3);
      } else {
        alert('生成失败：未返回任何图片，请重试');
      }
    } catch (error) {
      console.error('Generate error:', error);
      alert('生成图片失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 完全重置，回到第一步
  const handleReset = () => {
    setStep(0);
    setNewsList([]);
    setGeneratedImages([]);
  };

  // 重新选择模板，保留新闻列表，回到模板选择步骤
  const handleRegenerate = () => {
    setLoading(false);
    setGeneratedImages([]);
    setStep(2);
  };

  // 直接重新生成，用上次相同的配置
  const handleDirectRegenerate = async () => {
    if (!lastConfig) {
      handleRegenerate();
      return;
    }
    
    setGeneratedImages([]);
    await handleGenerate(lastConfig.templateId, lastConfig.textRatio, lastConfig.overviewStyle);
  };

  // 单张图片重新生成
  const handleRegenerateSingle = async (type: 'overview' | 'detail', index: number) => {
    if (!lastConfig) return;
    
    try {
      const result = await newsApi.regenerateSingle({
        image_type: type,
        index,
        news_list: newsList,
        template_id: lastConfig.templateId,
        text_ratio: lastConfig.textRatio,
        overview_style: lastConfig.overviewStyle,
      });
      
      // 替换对应位置的图片
      setGeneratedImages(prev => prev.map((img, i) => {
        if (type === 'overview' && img.type === 'overview') {
          return { ...img, url: result.url };
        }
        if (type === 'detail' && img.type === 'detail') {
          // 详情图索引：跳过 overview，所以详情图从索引1开始
          const detailIndex = prev.filter((_, j) => j < i && prev[j].type === 'detail').length;
          if (detailIndex === index) {
            return { ...img, url: result.url };
          }
        }
        return img;
      }));
    } catch (error) {
      console.error('Regenerate single error:', error);
      alert('重新生成失败，请重试');
    }
  };

  return (
    <AppLayout>
      <StepIndicator currentStep={step} steps={STEPS} />

      <div className="glass-card p-10 rounded-3xl h-[calc(100vh-200px)] relative flex flex-col overflow-y-auto overflow-x-hidden">
        {/* 背景装饰 */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/20 rounded-full blur-[100px]" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-secondary/20 rounded-full blur-[100px]" />
        
        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          {step === 0 && (
            <TextInputStep onNext={handleParse} loading={loading} />
          )}
          
          {step === 1 && (
            <NewsConfirmStep 
              newsList={newsList} 
              onUpdate={setNewsList}
              onNext={handleConfirmNews}
              onPrev={handlePrevStep}
            />
          )}
          
          {step === 2 && (
            <TemplateSelectStep 
              onSelect={handleSelectTemplateAndGenerate}
              onPrev={handlePrevStep}
              loading={loading}
              newsCount={newsList.length}
            />
          )}
          
          {step === 3 && (
            <GenerateResultStep 
              images={generatedImages}
              onReset={handleReset}
              onRegenerate={handleRegenerate}
              onDirectRegenerate={handleDirectRegenerate}
              onRegenerateSingle={handleRegenerateSingle}
            />
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default Home;
