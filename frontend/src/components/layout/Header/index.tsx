import { Link } from 'react-router-dom';
import { Bell, Search, Menu, User } from 'lucide-react';
import { useState } from 'react';

const Header = () => {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="h-16 border-b border-border/50 bg-bg-dark/90 backdrop-blur-xl flex items-center justify-between px-6 sticky top-0 z-50">
      {/* 左侧 Logo 和品牌 */}
      <div className="flex items-center gap-3">
        <Link to="/" className="flex items-center gap-3 group">
          {/* Logo */}
          <div className="relative">
            <img 
              src="/logo.png" 
              alt="星星 Logo" 
              className="w-10 h-10 rounded-xl shadow-lg shadow-purple-500/30 group-hover:shadow-purple-500/50 group-hover:scale-105 transition-all duration-300 object-cover"
            />
          </div>
          {/* 品牌名 */}
          <div className="hidden sm:block">
            <h1 className="font-black text-xl tracking-tight">
              <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
                Artify
              </span>
            </h1>
            <p className="text-[10px] text-text-secondary/70 tracking-wider">让艺术变简单</p>
          </div>
        </Link>
      </div>

      {/* 中间搜索框 */}
      <div className="hidden md:flex flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <input
            type="text"
            placeholder="搜索模板、素材、历史记录..."
            className="w-full h-10 pl-10 pr-4 text-sm bg-white/5 border border-white/10 rounded-full text-white placeholder-text-secondary/60 focus:outline-none focus:border-purple-500/50 focus:bg-white/10 transition-all duration-300"
          />
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary/60" />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-text-secondary/40 hidden lg:block">⌘K</span>
        </div>
      </div>

      {/* 右侧操作区 */}
      <div className="flex items-center gap-2">
        {/* 移动端搜索按钮 */}
        <button 
          onClick={() => setSearchOpen(!searchOpen)}
          className="md:hidden p-2.5 text-text-secondary hover:text-white hover:bg-white/10 rounded-full transition-colors"
        >
          <Search size={18} />
        </button>

        {/* 通知 */}
        <button className="relative p-2.5 text-text-secondary hover:text-white hover:bg-white/10 rounded-full transition-colors">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
        </button>

        {/* 分割线 */}
        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* 用户头像 */}
        <button className="flex items-center gap-2 p-1.5 hover:bg-white/5 rounded-full transition-colors">
          <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
            <User size={16} />
          </div>
        </button>

        {/* 移动端菜单按钮 */}
        <button className="md:hidden p-2.5 text-text-secondary hover:text-white hover:bg-white/10 rounded-full transition-colors">
          <Menu size={20} />
        </button>
      </div>
    </header>
  );
};

export default Header;
