import AppLayout from '@/components/layout/AppLayout';
import { TrendingUp, Image, Calendar, Clock, BarChart2, PieChart } from 'lucide-react';

const Analytics = () => {
  const stats = [
    { label: '本月生成', value: '128', icon: <Image size={20} />, change: '+12%' },
    { label: '节省时间', value: '48h', icon: <Clock size={20} />, change: '+8%' },
    { label: '使用天数', value: '23', icon: <Calendar size={20} />, change: '+5%' },
    { label: '效率提升', value: '3.2x', icon: <TrendingUp size={20} />, change: '+15%' },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-2xl font-bold text-white">使用统计</h1>
          <p className="text-text-secondary text-sm mt-1">查看您的创作数据和效率分析</p>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
            <div key={idx} className="glass-card p-6 rounded-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">{stat.icon}</div>
                <span className="text-xs font-bold text-green-400">{stat.change}</span>
              </div>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-text-secondary mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* 图表区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6 rounded-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-white font-bold">生成趋势</h3>
              <BarChart2 size={20} className="text-text-secondary" />
            </div>
            <div className="h-64 flex items-end justify-between gap-2">
              {[40, 65, 45, 80, 55, 90, 70].map((height, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                  <div 
                    className="w-full bg-gradient-to-t from-primary to-secondary rounded-t-lg transition-all hover:opacity-80"
                    style={{ height: `${height}%` }}
                  />
                  <span className="text-xs text-text-secondary">{['一', '二', '三', '四', '五', '六', '日'][idx]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 rounded-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-white font-bold">类型分布</h3>
              <PieChart size={20} className="text-text-secondary" />
            </div>
            <div className="flex items-center justify-center h-64">
              <div className="relative w-48 h-48">
                <svg viewBox="0 0 100 100" className="transform -rotate-90">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#6366f1" strokeWidth="20" strokeDasharray="125.6 251.2" />
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#8b5cf6" strokeWidth="20" strokeDasharray="75.4 251.2" strokeDashoffset="-125.6" />
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#ec4899" strokeWidth="20" strokeDasharray="50.24 251.2" strokeDashoffset="-201" />
                </svg>
              </div>
            </div>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-sm text-text-secondary">新闻封面 50%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary" />
                <span className="text-sm text-text-secondary">社交海报 30%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-pink-500" />
                <span className="text-sm text-text-secondary">其他 20%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Analytics;
