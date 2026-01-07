import { Link } from 'react-router-dom';
import { 
  Sparkles, Zap, ArrowRight, 
  MessageSquare, Play, ChevronDown,
  Palette, Presentation, Newspaper, Image, Video, FileText, LayoutTemplate, History
} from 'lucide-react';
import { useState, useEffect } from 'react';

// 功能卡片数据 - 与侧边栏菜单一致
const features = [
  {
    icon: <Palette className="w-6 h-6" />,
    title: '图解空间',
    description: 'AI 智能图片创作，文生图、图生图、局部重绘、智能精修',
    gradient: 'from-violet-500 to-purple-600',
    path: '/studio',
    badge: 'NEW',
    delay: 0,
  },
  {
    icon: <Sparkles className="w-6 h-6" />,
    title: 'AI早简报',
    description: '一键生成精美新闻长图，自动排版，多种模板可选',
    gradient: 'from-orange-500 to-red-500',
    path: '/news',
    badge: 'HOT',
    delay: 0.1,
  },
  {
    icon: <Presentation className="w-6 h-6" />,
    title: 'PPT 生成',
    description: 'AI 自动生成演示文稿，智能排版，一键导出',
    gradient: 'from-blue-500 to-cyan-500',
    path: '/ppt',
    badge: 'HOT',
    delay: 0.2,
  },
  {
    icon: <Newspaper className="w-6 h-6" />,
    title: '新闻封面',
    description: '快速生成新闻封面图，多种风格模板',
    gradient: 'from-pink-500 to-rose-500',
    path: '/news-cover',
    delay: 0.3,
  },
  {
    icon: <Image className="w-6 h-6" />,
    title: '社交海报',
    description: '一键生成社交媒体海报，支持多种尺寸',
    gradient: 'from-emerald-500 to-teal-500',
    path: '/social-poster',
    delay: 0.4,
  },
  {
    icon: <Video className="w-6 h-6" />,
    title: '视频封面',
    description: '生成吸睛的视频封面，提升点击率',
    gradient: 'from-amber-500 to-orange-500',
    path: '/video-cover',
    delay: 0.5,
  },
];

// 资源管理功能
const resourceFeatures = [
  {
    icon: <LayoutTemplate className="w-5 h-5" />,
    title: '模板素材',
    description: '丰富的模板库，一键套用',
    path: '/templates',
  },
  {
    icon: <History className="w-5 h-5" />,
    title: '历史记录',
    description: '查看所有创作历史',
    path: '/history',
  },
];

// 展示图片 - 使用本地图片或更稳定的 CDN
const showcaseImages = [
  'https://picsum.photos/800/600?random=1',
  'https://picsum.photos/800/600?random=2',
  'https://picsum.photos/800/600?random=3',
];

const Landing = () => {
  const [currentImage, setCurrentImage] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [imageLoadErrors, setImageLoadErrors] = useState<boolean[]>([false, false, false]);

  // 图片轮播
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % showcaseImages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // 鼠标跟踪（用于光效）
  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  // 处理图片加载错误
  const handleImageError = (index: number) => {
    const newErrors = [...imageLoadErrors];
    newErrors[index] = true;
    setImageLoadErrors(newErrors);
  };

  return (
    <div className="min-h-screen bg-[#030712] text-white overflow-x-hidden">
      {/* 背景装饰 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {/* 渐变光晕 */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-violet-500/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-500/10 rounded-full blur-[150px]" />
        
        {/* 网格背景 */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(rgba(139, 92, 246, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(139, 92, 246, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }}
        />
        
        {/* 星星装饰 */}
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white/30 rounded-full animate-twinkle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* 顶部导航 */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#030712]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl" />
            <span className="font-bold text-xl bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Artify
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/studio" className="px-5 py-2 bg-gradient-to-r from-violet-500 to-purple-600 rounded-full text-sm font-medium hover:shadow-lg hover:shadow-violet-500/30 transition-all">
              开始创作
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero 区域 */}
      <section className="relative min-h-screen flex items-center justify-center pt-16" onMouseMove={handleMouseMove}>
        {/* 鼠标跟随光效 */}
        <div
          className="absolute w-[400px] h-[400px] bg-violet-500/20 rounded-full blur-[100px] pointer-events-none transition-all duration-300"
          style={{
            left: mousePosition.x - 200,
            top: mousePosition.y - 200,
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
          {/* 副标题横幅 - 文字两边渐变淡化 + 下划线闪光 */}
          <div className="relative inline-flex items-center mb-12 animate-fadeInUp">
            {/* 渐变下划线 */}
            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />
            {/* 闪光滑轨 */}
            <div className="absolute bottom-0 left-0 right-0 h-[1px] overflow-hidden">
              <div className="h-full w-16 bg-gradient-to-r from-transparent via-white to-transparent animate-shine" />
            </div>
            {/* 文字两边渐变淡化 */}
            <span className="px-4 py-2 text-sm md:text-base bg-gradient-to-r from-gray-600 via-gray-300 to-gray-600 bg-clip-text text-transparent font-medium">
              懂你所想的图片创作空间 —— 让每一个想法都能成为精美的视觉作品
            </span>
          </div>

          {/* 主标题 */}
          <h1 className="text-6xl md:text-8xl font-black leading-[1.3] mb-16 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            <span className="bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
              思想有形
            </span>
            <br />
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent mt-4 inline-block">
              创意无界
            </span>
          </h1>

          {/* CTA 按钮 */}
          <div className="flex items-center justify-center animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
            <Link 
              to="/studio" 
              className="group flex items-center gap-2 px-8 py-4 bg-white/10 border border-white/20 rounded-2xl text-base font-medium text-white hover:bg-white/15 hover:border-white/30 transition-all duration-300"
            >
              <Sparkles size={18} className="text-violet-400" />
              立即体验
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform text-gray-400" />
            </Link>
          </div>
        </div>
      </section>

      {/* 作品展示区 */}
      <section className="relative py-24 overflow-hidden">
        {/* 背景装饰 - 虚化光晕 */}
        <div className="absolute inset-0 bg-gradient-to-b from-violet-500/5 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-violet-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/3 w-[300px] h-[300px] bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* 左侧文字 */}
            <div>
              <h2 className="text-3xl md:text-5xl font-bold mb-6">
                <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  将想象变为
                </span>
                <br />
                <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  视觉现实
                </span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                无论是产品海报、社交媒体图片、还是艺术创作，Artify 都能帮你轻松实现。
                只需简单描述，AI 就能理解你的创意意图，生成令人惊艳的视觉作品。
              </p>
              <div className="flex flex-wrap gap-3">
                {['新闻图解', 'PPT演示', '社交海报', '视频封面', '品牌设计'].map((tag) => (
                  <span key={tag} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-gray-300">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* 右侧图片展示 - 使用渐变背景作为占位 */}
            <div className="relative">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-violet-500/10">
                {/* 渐变背景占位 */}
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/20 via-purple-500/20 to-fuchsia-500/20" />
                
                {/* 装饰性图案 */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center">
                      <Palette size={40} className="text-white" />
                    </div>
                    <p className="text-white font-semibold text-lg">AI 创意作品展示</p>
                    <p className="text-gray-400 text-sm mt-1">点击体验生成</p>
                  </div>
                </div>
                
                {/* 实际图片（如果加载成功） */}
                {showcaseImages.map((src, index) => (
                  !imageLoadErrors[index] && (
                    <img
                      key={index}
                      src={src}
                      alt={`作品展示 ${index + 1}`}
                      onError={() => handleImageError(index)}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                        index === currentImage && !imageLoadErrors[index] ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )
                ))}
                
                {/* 渐变遮罩 */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-transparent" />
              </div>
              
              {/* 装饰元素 */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-violet-500/20 rounded-full blur-2xl" />
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl" />
              
              {/* 轮播指示器 */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {showcaseImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImage(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentImage ? 'w-6 bg-violet-500' : 'bg-white/30 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 对话式交互区 */}
      <section className="relative py-24">
        {/* 背景虚化光晕 */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] bg-fuchsia-500/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex p-4 bg-white/5 border border-white/10 rounded-3xl mb-8">
            <MessageSquare size={32} className="text-violet-400" />
          </div>
          <h2 className="text-3xl md:text-5xl font-bold mb-6">
            <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              像聊天一样简单
            </span>
          </h2>
          <p className="text-gray-400 text-lg mb-12 max-w-2xl mx-auto">
            无需学习复杂的工具，只需用自然语言描述你的想法，AI 会理解并为你创作。
            不满意？继续对话调整，直到完美。
          </p>
          
          {/* 模拟对话框 */}
          <div className="relative max-w-2xl mx-auto bg-[#0a0a14] border border-white/10 rounded-3xl p-6 text-left">
            <div className="space-y-4">
              {/* 用户消息 */}
              <div className="flex justify-end">
                <div className="px-4 py-3 bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl rounded-br-sm max-w-[80%]">
                  <p className="text-sm">帮我设计一个科技公司的 Logo，要简约现代风格，蓝紫渐变色</p>
                </div>
              </div>
              
              {/* AI 响应 */}
              <div className="flex gap-3">
                <img src="/logo.png" alt="AI" className="w-8 h-8 rounded-lg flex-shrink-0" />
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm">
                  <p className="text-sm text-gray-300">好的，我来为您设计一个简约现代的科技公司 Logo...</p>
                </div>
              </div>
            </div>
            
            {/* 输入框 */}
            <div className="mt-6 flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-2">
              <input 
                type="text" 
                placeholder="描述你的创意想法..." 
                className="flex-1 bg-transparent px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none"
                disabled
              />
              <button className="p-2 bg-gradient-to-r from-violet-500 to-purple-600 rounded-xl">
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 功能展示区 */}
      <section className="relative py-24 overflow-hidden">
        {/* 背景虚化光晕 */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-violet-500/5 to-transparent pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/3 left-1/4 w-[350px] h-[350px] bg-violet-500/10 rounded-full blur-[90px] pointer-events-none" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* 左侧功能列表 */}
            <div className="space-y-6">
              {features.map((feature, index) => (
                <Link
                  key={index}
                  to={feature.path}
                  className="group flex items-start gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all duration-300"
                >
                  <div className={`flex-shrink-0 p-3 bg-gradient-to-br ${feature.gradient} rounded-xl`}>
                    {feature.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-white group-hover:text-violet-300 transition-colors">
                        {feature.title}
                      </h3>
                      {feature.badge && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${feature.badge === 'NEW' ? 'bg-violet-500/20 text-violet-300' : 'bg-gradient-to-r from-orange-500 to-red-500 text-white'}`}>
                          {feature.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-sm">{feature.description}</p>
                  </div>
                  <ArrowRight size={16} className="flex-shrink-0 text-gray-500 group-hover:text-violet-400 group-hover:translate-x-1 transition-all mt-3" />
                </Link>
              ))}
            </div>

            {/* 右侧标题和描述 */}
            <div>
              <h2 className="text-3xl md:text-5xl font-bold mb-6">
                <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  智能创作
                </span>
                <br />
                <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  六大能力
                </span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                从新闻图解到 PPT 演示，从社交海报到视频封面，六大核心功能模块满足你所有的创作需求。
                每一个功能都经过精心打磨，让创作变得简单高效。
              </p>
              <div className="flex flex-wrap gap-3">
                {['AI 智能', '一键生成', '多种风格', '快速导出', '持续迭代'].map((tag) => (
                  <span key={tag} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-gray-300">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 底部 */}
      <footer className="relative py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.png" alt="Logo" className="w-8 h-8 rounded-lg" />
            <span className="font-bold text-lg bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Artify
            </span>
          </div>
          <p className="text-gray-500 text-sm">
            思想有形，创意无界 —— 让艺术变简单
          </p>
          <p className="text-gray-600 text-xs mt-4">
            © 2024 Artify. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
