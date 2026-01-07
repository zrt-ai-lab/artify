import { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/common/Button';
import { User, Bell, Palette, Key, Shield, Save } from 'lucide-react';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');

  const tabs = [
    { id: 'profile', label: '个人资料', icon: <User size={18} /> },
    { id: 'notifications', label: '通知设置', icon: <Bell size={18} /> },
    { id: 'appearance', label: '外观主题', icon: <Palette size={18} /> },
    { id: 'api', label: 'API 配置', icon: <Key size={18} /> },
    { id: 'privacy', label: '隐私安全', icon: <Shield size={18} /> },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-2xl font-bold text-white">设置</h1>
          <p className="text-text-secondary text-sm mt-1">管理您的账户和应用偏好</p>
        </div>

        <div className="flex gap-6">
          {/* 左侧标签栏 */}
          <div className="w-48 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-secondary hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.icon}
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* 右侧内容区 */}
          <div className="flex-1 glass-card p-6 rounded-xl">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white">个人资料</h3>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    U
                  </div>
                  <Button variant="secondary">更换头像</Button>
                </div>
                <div className="grid gap-4">
                  <div>
                    <label className="text-sm text-text-secondary mb-2 block">用户名</label>
                    <input type="text" defaultValue="User" className="w-full px-4 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm text-text-secondary mb-2 block">邮箱</label>
                    <input type="email" defaultValue="user@example.com" className="w-full px-4 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary" />
                  </div>
                </div>
                <Button><Save size={16} /> 保存更改</Button>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white">通知设置</h3>
                <div className="space-y-4">
                  {['生成完成通知', '新模板上线', '系统更新', '营销推送'].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-3 border-b border-border/50">
                      <span className="text-white">{item}</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked={idx < 2} className="sr-only peer" />
                        <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white">外观主题</h3>
                <div className="grid grid-cols-3 gap-4">
                  {['深色模式', '浅色模式', '跟随系统'].map((theme, idx) => (
                    <button
                      key={theme}
                      className={`p-4 rounded-xl border transition-all ${
                        idx === 0 ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className={`w-full aspect-video rounded-lg mb-3 ${idx === 0 ? 'bg-slate-800' : idx === 1 ? 'bg-slate-200' : 'bg-gradient-to-r from-slate-800 to-slate-200'}`} />
                      <span className="text-sm text-white">{theme}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'api' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white">API 配置</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-text-secondary mb-2 block">Lyra API Key</label>
                    <input type="password" defaultValue="sk-xxxxx" className="w-full px-4 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-sm text-text-secondary mb-2 block">OpenAI API Key</label>
                    <input type="password" defaultValue="sk-xxxxx" className="w-full px-4 py-2 bg-white/5 border border-border rounded-lg text-white focus:outline-none focus:border-primary" />
                  </div>
                </div>
                <Button><Save size={16} /> 保存配置</Button>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-white">隐私安全</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-border/50">
                    <div>
                      <p className="text-white">数据收集</p>
                      <p className="text-xs text-text-secondary">允许收集匿名使用数据以改进服务</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-white/10 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                    </label>
                  </div>
                  <Button variant="danger">删除账户</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Settings;
