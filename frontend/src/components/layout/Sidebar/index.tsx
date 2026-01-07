import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  LayoutTemplate, 
  History, 
  Sparkles,
  Newspaper,
  Image,
  Video,
  FileText,
  User,
  HelpCircle,
  Zap,
  Presentation,
  X,
  Palette,
  PanelLeftClose
} from 'lucide-react';

interface MenuItem {
  icon: React.ReactNode;
  label: string;
  path: string;
  badge?: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: '智能创作',
    items: [
      { icon: <Palette size={18} />, label: '图解空间', path: '/studio', badge: 'NEW' },
      { icon: <Sparkles size={18} />, label: 'AI早简报', path: '/news', badge: 'HOT' },
      { icon: <Presentation size={18} />, label: 'PPT 生成', path: '/ppt', badge: 'HOT' },
      { icon: <Newspaper size={18} />, label: '新闻封面', path: '/news-cover' },
      { icon: <Image size={18} />, label: '社交海报', path: '/social-poster' },
      { icon: <Video size={18} />, label: '视频封面', path: '/video-cover' },
      { icon: <FileText size={18} />, label: '文字绘境', path: '/article-image', badge: 'NEW' },
    ]
  },
  {
    title: '资源管理',
    items: [
      { icon: <LayoutTemplate size={18} />, label: '模板素材', path: '/templates' },
      { icon: <History size={18} />, label: '历史记录', path: '/history' },
    ]
  }
];

interface SidebarProps {
  onCollapse?: () => void;
}

const Sidebar = ({ onCollapse }: SidebarProps) => {
  const location = useLocation();
  const [showQRCode, setShowQRCode] = useState(false);

  return (
    <>
      <aside className="w-64 border-r border-border bg-bg-dark/50 backdrop-blur-sm flex-col hidden md:flex sticky top-16 h-[calc(100vh-64px)] overflow-y-auto z-20">
        {/* 菜单分组 */}
        <div className="flex-1 px-3 py-4 space-y-6">
          {menuGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <h3 className="px-3 text-xs font-bold text-text-secondary/60 uppercase tracking-wider mb-2">
                {group.title}
              </h3>
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group ${
                        isActive
                          ? 'bg-primary/10 text-primary border-l-2 border-primary'
                          : 'text-text-secondary hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-primary' : 'text-text-secondary group-hover:text-white'}>
                          {item.icon}
                        </span>
                        {item.label}
                      </div>
                      {item.badge && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* 底部操作 */}
        <div className="border-t border-border p-4 space-y-1">
          <button
            onClick={() => setShowQRCode(true)}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-text-secondary hover:text-white hover:bg-white/5 rounded-lg transition-colors w-full"
          >
            <User size={18} />
            关于作者
          </button>
          <Link
            to="/help"
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-text-secondary hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          >
            <HelpCircle size={18} />
            帮助中心
          </Link>
        </div>
      </aside>

      {/* 二维码弹窗 */}
      {showQRCode && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowQRCode(false)}
        >
          <div 
            className="relative bg-[#1a1a1a] rounded-2xl p-6 shadow-2xl border border-white/10 max-w-sm w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 关闭按钮 */}
            <button
              onClick={() => setShowQRCode(false)}
              className="absolute top-3 right-3 p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>

            {/* 标题 */}
            <div className="text-center mb-4">
              <h3 className="text-xl font-bold text-white mb-1">翟星人的实验室</h3>
              <p className="text-sm text-gray-400">扫码添加微信，交流学习</p>
            </div>

            {/* 二维码图片 */}
            <div className="flex justify-center mb-4">
              <div className="bg-white p-3 rounded-xl">
                <img 
                  src="/vx.jpg" 
                  alt="微信二维码" 
                  className="w-48 h-48 object-contain"
                />
              </div>
            </div>

            {/* 底部信息 */}
            <div className="text-center text-sm text-gray-400">
              <p>欢迎交流 AI 技术 & 产品</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
