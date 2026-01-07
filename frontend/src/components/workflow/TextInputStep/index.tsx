import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import Button from '@/components/common/Button';
import { TextArea } from '@/components/common/Input';

interface TextInputStepProps {
  onNext: (text: string) => void;
  loading: boolean;
}

const TextInputStep = ({ onNext, loading }: TextInputStepProps) => {
  const [text, setText] = useState('');

  return (
    <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 顶部：标题 + 按钮 */}
      <div className="flex justify-between items-center flex-shrink-0 pb-3 mb-3 border-b border-border/30">
        <div className="text-text-secondary text-sm">
          将杂乱的新闻内容粘贴于此，AI 将为您自动提取结构化数据。
        </div>
        <Button
          onClick={() => onNext(text)}
          loading={loading}
          disabled={!text.trim()}
          className="px-6 py-2 rounded-xl"
        >
          {loading ? 'AI 解析中...' : (
            <>
              <Sparkles size={16} />
              下一步：解析新闻
            </>
          )}
        </Button>
      </div>

      {/* 输入框区域 - 填充剩余全部空间 */}
      <div className="relative group flex-1">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary to-secondary rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-500" />
        <TextArea
          className="relative w-full h-full p-4 text-base leading-relaxed resize-none"
          placeholder="// 粘贴新闻内容..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
    </div>
  );
};

export default TextInputStep;
