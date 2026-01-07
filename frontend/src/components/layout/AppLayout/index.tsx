import { ReactNode, useState } from 'react';
import Header from '../Header';
import Sidebar from '../Sidebar';
import { PanelLeft, PanelLeftClose } from 'lucide-react';

interface AppLayoutProps {
  children: ReactNode;
  fullWidth?: boolean;
  hideSidebar?: boolean;
}

const AppLayout = ({ children, fullWidth = false, hideSidebar = false }: AppLayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(hideSidebar);
  
  return (
    <div className="h-screen bg-bg-dark flex flex-col overflow-hidden">
      <Header />
      <div className="flex flex-1 min-h-0 relative">
        {/* 侧边栏 */}
        {!sidebarCollapsed && (
          <Sidebar onCollapse={() => setSidebarCollapsed(true)} />
        )}
        
        {/* 统一的收缩/展开按钮 - 固定在侧边栏边缘 */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className={`absolute z-30 top-1/2 -translate-y-1/2 w-5 h-10 bg-[#1a1a2e] border border-border rounded-r-md flex items-center justify-center text-text-secondary hover:text-white hover:bg-violet-500/30 transition-all ${
            sidebarCollapsed ? 'left-0' : 'left-64 -ml-px'
          }`}
          title={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
        >
          {sidebarCollapsed ? <PanelLeft size={12} /> : <PanelLeftClose size={12} />}
        </button>
        <main className={`flex-1 flex flex-col min-h-0 ${fullWidth ? 'p-4' : 'p-6 md:p-8'}`}>
          {fullWidth ? (
            <div className="flex-1 min-h-0">{children}</div>
          ) : (
            <div className="flex-1 min-h-0 max-w-7xl mx-auto w-full overflow-x-hidden overflow-y-auto">
              {children}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
