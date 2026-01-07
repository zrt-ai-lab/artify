import { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { ChevronLeft, ChevronRight, Image } from 'lucide-react';

const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  // 模拟有创作记录的日期
  const activeDays = [3, 5, 8, 12, 15, 18, 20, 22, 25];
  
  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-2xl font-bold text-white">生成日历</h1>
          <p className="text-text-secondary text-sm mt-1">查看您每日的创作记录</p>
        </div>

        <div className="glass-card p-6 rounded-xl">
          {/* 月份导航 */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentDate(new Date(year, month - 1))}
              className="p-2 text-text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="text-xl font-bold text-white">
              {year}年 {monthNames[month]}
            </h2>
            <button
              onClick={() => setCurrentDate(new Date(year, month + 1))}
              className="p-2 text-text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* 星期标题 */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {['日', '一', '二', '三', '四', '五', '六'].map((day) => (
              <div key={day} className="text-center text-sm text-text-secondary font-medium py-2">
                {day}
              </div>
            ))}
          </div>

          {/* 日期格子 */}
          <div className="grid grid-cols-7 gap-2">
            {days.map((day, idx) => (
              <div
                key={idx}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${
                  day
                    ? activeDays.includes(day)
                      ? 'bg-primary/10 border border-primary/30 cursor-pointer hover:border-primary'
                      : 'bg-white/5 hover:bg-white/10 cursor-pointer'
                    : ''
                }`}
              >
                {day && (
                  <>
                    <span className={`text-lg font-medium ${activeDays.includes(day) ? 'text-primary' : 'text-white'}`}>
                      {day}
                    </span>
                    {activeDays.includes(day) && (
                      <div className="flex items-center gap-1 mt-1">
                        <Image size={12} className="text-primary" />
                        <span className="text-xs text-primary">{Math.floor(Math.random() * 5) + 1}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 统计摘要 */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 rounded-xl text-center">
            <p className="text-3xl font-bold text-white">{activeDays.length}</p>
            <p className="text-sm text-text-secondary mt-1">活跃天数</p>
          </div>
          <div className="glass-card p-4 rounded-xl text-center">
            <p className="text-3xl font-bold text-white">42</p>
            <p className="text-sm text-text-secondary mt-1">本月生成</p>
          </div>
          <div className="glass-card p-4 rounded-xl text-center">
            <p className="text-3xl font-bold text-white">4.7</p>
            <p className="text-sm text-text-secondary mt-1">日均创作</p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Calendar;
