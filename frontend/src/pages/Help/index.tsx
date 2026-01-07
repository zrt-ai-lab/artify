import { 
  HelpCircle, Book, MessageSquare, Mail, 
  Palette, Sparkles, Presentation, Newspaper, Image, Video, FileText,
  LayoutTemplate, History, ChevronRight, ExternalLink,
  Zap, Lightbulb, Target, CheckCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';

// 功能模块帮助数据
const featureHelps = [
  {
    icon: <Palette className="w-5 h-5" />,
    title: '图解空间',
    badge: 'NEW',
    path: '/studio',
    description: 'AI 智能图片创作平台',
    features: [
      '文生图：用文字描述生成精美图片',
      '图生图：上传图片进行风格转换',
      '局部重绘：选择区域精准修改',
      '智能精修：AI 优化图片细节',
    ],
    tips: '建议使用详细的描述词，包括目标、尺寸、色彩、风格等要素，效果更佳。',
  },
  {
    icon: <Sparkles className="w-5 h-5" />,
    title: 'AI早简报',
    badge: 'HOT',
    path: '/news',
    description: '一键生成精美新闻长图',
    features: [
      '智能解析：粘贴新闻自动提取要点',
      '多种模板：科技、财经、社会等风格',
      '批量生成：支持多条新闻同时处理',
      '一键导出：高清图片即时下载',
    ],
    tips: '粘贴新闻原文时，建议保留标题和正文的完整内容，AI 会自动提取关键信息。',
  },
  {
    icon: <Presentation className="w-5 h-5" />,
    title: 'PPT 生成',
    badge: 'HOT',
    path: '/ppt',
    description: 'AI 自动生成演示文稿',
    features: [
      '智能大纲：根据主题自动生成结构',
      '多种风格：商务、科技、简约等模板',
      '内容填充：AI 自动补充演讲要点',
      '一键导出：支持 PPTX 格式下载',
    ],
    tips: '输入清晰的主题和要点，AI 会根据内容智能规划幻灯片结构。',
  },
  {
    icon: <Newspaper className="w-5 h-5" />,
    title: '新闻封面',
    path: '/news-cover',
    description: '快速生成新闻封面图',
    features: [
      '多种尺寸：适配各平台发布需求',
      '风格模板：专业新闻设计风格',
      '智能排版：标题文字自动适配',
      '品牌定制：支持添加 Logo 水印',
    ],
    tips: '选择合适的模板后，修改标题和副标题即可快速生成封面。',
  },
  {
    icon: <Image className="w-5 h-5" />,
    title: '社交海报',
    path: '/social-poster',
    description: '一键生成社交媒体海报',
    features: [
      '平台适配：微信、微博、小红书等',
      '营销模板：促销、活动、公告等',
      '个性定制：颜色、字体自由调整',
      '快速导出：多尺寸同时生成',
    ],
    tips: '根据发布平台选择对应尺寸模板，效果更专业。',
  },
  {
    icon: <Video className="w-5 h-5" />,
    title: '视频封面',
    path: '/video-cover',
    description: '生成吸睛的视频封面',
    features: [
      '平台适配：B站、抖音、YouTube等',
      '吸睛设计：高点击率封面模板',
      '文字特效：标题文字风格多样',
      '快速迭代：一键生成多个版本',
    ],
    tips: '视频封面建议使用高对比度颜色和醒目标题，提升点击率。',
  },
];

// 资源管理帮助
const resourceHelps = [
  {
    icon: <LayoutTemplate className="w-5 h-5" />,
    title: '模板素材',
    path: '/templates',
    description: '管理和使用模板资源',
    features: [
      '模板库：丰富的预设模板',
      '收藏管理：保存常用模板',
      '自定义：创建个性化模板',
      '分类筛选：快速找到需要的模板',
    ],
  },
  {
    icon: <History className="w-5 h-5" />,
    title: '历史记录',
    path: '/history',
    description: '查看和管理创作历史',
    features: [
      '创作记录：所有生成作品存档',
      '快速重用：基于历史再次生成',
      '批量管理：删除或导出记录',
      '搜索筛选：按时间、类型查找',
    ],
  },
];

// 常见问题
const faqs = [
  {
    question: '生成的图片质量不理想怎么办？',
    answer: '尝试使用更详细的描述词，包括具体的风格、色彩、构图要求。在图解空间中，可以使用局部重绘功能进行精细调整。',
  },
  {
    question: '如何保存生成的作品？',
    answer: '所有生成的图片都可以点击下载按钮保存到本地。同时，作品会自动保存在"历史记录"中，方便随时查看和重用。',
  },
  {
    question: 'PPT 导出后格式不对怎么办？',
    answer: '确保使用最新版本的 Office 或 WPS 打开。如果格式异常，可以尝试导出 PDF 格式，保证显示效果一致。',
  },
  {
    question: '图片生成速度慢是什么原因？',
    answer: 'AI 图片生成需要一定时间处理，通常 10-30 秒完成。如果超时，可能是网络问题，建议刷新页面重试。',
  },
  {
    question: '可以商用生成的内容吗？',
    answer: 'AI 生成的内容可用于商业用途，但建议检查是否涉及特定品牌、人物肖像等版权内容，避免侵权风险。',
  },
];

const Help = () => {
  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-12">
        {/* 页面标题 */}
        <div className="text-center">
          <div className="inline-flex p-4 bg-violet-500/10 rounded-2xl mb-4">
            <HelpCircle className="w-8 h-8 text-violet-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">帮助中心</h1>
          <p className="text-gray-400">了解 Artify 的各项功能，快速上手创作</p>
        </div>

        {/* 快速入门 */}
        <section className="bg-gradient-to-br from-violet-500/10 to-purple-500/10 border border-violet-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Zap className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold text-white">快速入门</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-black/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-violet-500 rounded-full flex items-center justify-center text-white text-xs font-bold">1</div>
                <span className="text-white font-medium">选择功能</span>
              </div>
              <p className="text-sm text-gray-400">从左侧菜单选择需要的创作功能，如图解空间、AI早简报、PPT 生成等</p>
            </div>
            <div className="bg-black/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-violet-500 rounded-full flex items-center justify-center text-white text-xs font-bold">2</div>
                <span className="text-white font-medium">输入内容</span>
              </div>
              <p className="text-sm text-gray-400">输入文字描述或上传图片素材，AI 将根据您的需求进行智能创作</p>
            </div>
            <div className="bg-black/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-violet-500 rounded-full flex items-center justify-center text-white text-xs font-bold">3</div>
                <span className="text-white font-medium">导出作品</span>
              </div>
              <p className="text-sm text-gray-400">生成完成后，点击下载按钮保存作品，支持多种格式和尺寸</p>
            </div>
          </div>
        </section>

        {/* 智能创作功能 */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-semibold text-white">智能创作功能</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {featureHelps.map((item, index) => (
              <div key={index} className="bg-[#1a1a2e] border border-white/10 rounded-xl p-5 hover:border-violet-500/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-violet-500/20 rounded-lg text-violet-400">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold flex items-center gap-2">
                        {item.title}
                        {item.badge && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.badge === 'NEW' ? 'bg-violet-500/20 text-violet-300' : 'bg-gradient-to-r from-orange-500 to-red-500 text-white'}`}>
                            {item.badge}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-gray-500">{item.description}</p>
                    </div>
                  </div>
                  <Link to={item.path} className="p-1.5 text-gray-500 hover:text-violet-400 hover:bg-violet-500/10 rounded-lg transition-colors">
                    <ExternalLink size={14} />
                  </Link>
                </div>
                <ul className="space-y-1.5 mb-3">
                  {item.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-400">
                      <CheckCircle size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                {item.tips && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                    <p className="text-xs text-amber-300">💡 {item.tips}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 资源管理 */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Target className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">资源管理</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {resourceHelps.map((item, index) => (
              <div key={index} className="bg-[#1a1a2e] border border-white/10 rounded-xl p-5 hover:border-violet-500/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{item.title}</h3>
                      <p className="text-xs text-gray-500">{item.description}</p>
                    </div>
                  </div>
                  <Link to={item.path} className="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors">
                    <ExternalLink size={14} />
                  </Link>
                </div>
                <ul className="space-y-1.5">
                  {item.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-400">
                      <CheckCircle size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* 常见问题 */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-semibold text-white">常见问题</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <details key={index} className="group bg-[#1a1a2e] border border-white/10 rounded-xl overflow-hidden">
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors">
                  <span className="text-white font-medium">{faq.question}</span>
                  <ChevronRight size={18} className="text-gray-500 group-open:rotate-90 transition-transform" />
                </summary>
                <div className="px-4 pb-4 text-sm text-gray-400">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 联系我们 */}
        <section className="text-center bg-[#1a1a2e] border border-white/10 rounded-xl p-8">
          <Mail className="w-8 h-8 text-violet-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-white mb-2">还有其他问题？</h2>
          <p className="text-gray-400 mb-4">欢迎通过以下方式联系我们</p>
          <div className="flex items-center justify-center gap-4">
            <a href="mailto:support@artify.ai" className="px-4 py-2 bg-violet-500/20 text-violet-300 rounded-lg hover:bg-violet-500/30 transition-colors text-sm">
              发送邮件
            </a>
            <span className="text-gray-500">或</span>
            <span className="text-gray-400 text-sm">扫描侧边栏"关于作者"二维码添加微信</span>
          </div>
        </section>
      </div>
    </AppLayout>
  );
};

export default Help;
