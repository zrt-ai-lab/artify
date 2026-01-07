import { Check } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: number;
  steps: string[];
}

const StepIndicator = ({ currentStep, steps }: StepIndicatorProps) => {
  return (
    <div className="relative flex items-center justify-between px-12 py-6 glass-card rounded-2xl mb-8">
      {/* 连接线 */}
      <div className="absolute left-12 right-12 top-1/2 h-0.5 bg-white/10" style={{ zIndex: 0 }} />
      
      {steps.map((label, idx) => {
        const isCompleted = currentStep > idx;
        const isActive = currentStep === idx;
        
        return (
          <div key={idx} className="flex flex-col items-center gap-3 relative z-10">
            {/* 圆形数字背景 */}
            <div className="relative">
              {/* 外层装饰圈 */}
              {isActive && (
                <div className="absolute -inset-1 rounded-full bg-primary/30 animate-pulse" />
              )}
              <div 
                className={`
                  relative w-12 h-12 rounded-full flex items-center justify-center font-bold text-base transition-all duration-500
                  ${isCompleted 
                    ? 'bg-gradient-to-br from-green-400 to-green-600 text-white shadow-[0_0_20px_rgba(34,197,94,0.5)]' 
                    : isActive
                      ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-[0_0_25px_rgba(99,102,241,0.6)] scale-110' 
                      : 'bg-[#1a1a2e] border-2 border-[#3d3d5c] text-[#a0a0b0]'}
                `}
              >
                {isCompleted ? <Check size={20} strokeWidth={3} /> : idx + 1}
              </div>
            </div>
            <span className={`
              text-xs font-semibold tracking-wider uppercase transition-colors duration-300
              ${isActive ? 'text-white' : isCompleted ? 'text-green-400' : 'text-[#a0a0b0]'}
            `}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default StepIndicator;
