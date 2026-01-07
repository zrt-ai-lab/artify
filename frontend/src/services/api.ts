import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 300000,  // 5分钟超时
});

export interface CreateTemplateRequest {
  name: string;
  description: string;
  thumbnail_url: string;
  style_config: {
    base_image_url?: string;
    prompt_prefix?: string;
    [key: string]: any;
  };
}

export interface UpdateTemplateRequest {
  name?: string;
  description?: string;
  thumbnail_url?: string;
  style_config?: {
    base_image_url?: string;
    prompt_prefix?: string;
    [key: string]: any;
  };
}

export const newsApi = {
  parseText: async (text: string) => {
    const response = await api.post('/parse', { text });
    return response.data;
  },
  
  getTemplates: async () => {
    const response = await api.get('/templates');
    return response.data;
  },
  
  getTemplate: async (templateId: string) => {
    const response = await api.get(`/templates/${templateId}`);
    return response.data;
  },
  
  createTemplate: async (data: CreateTemplateRequest) => {
    const response = await api.post('/templates', data);
    return response.data;
  },
  
  updateTemplate: async (templateId: string, data: UpdateTemplateRequest) => {
    const response = await api.put(`/templates/${templateId}`, data);
    return response.data;
  },
  
  deleteTemplate: async (templateId: string) => {
    const response = await api.delete(`/templates/${templateId}`);
    return response.data;
  },
  
  uploadThumbnail: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/templates/upload-thumbnail', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  
  generateImages: async (newsList: any[], templateId: string, textRatio: number = 20, overviewStyle: string = 'dashboard') => {
    const response = await api.post('/generate', {
      news_list: newsList,
      template_id: templateId,
      text_ratio: textRatio,
      overview_style: overviewStyle,
    });
    return response.data;
  },
  
  regenerateSingle: async (params: {
    image_type: 'overview' | 'detail';
    index: number;
    news_list: any[];
    template_id: string;
    text_ratio: number;
    overview_style: string;
  }) => {
    const response = await api.post('/regenerate-single', params);
    return response.data;
  },
};

// 历史记录 API
export const historyApi = {
  getHistory: async (page: number = 1, pageSize: number = 20) => {
    const response = await api.get('/history', { params: { page, page_size: pageSize } });
    return response.data;
  },
  
  getHistoryItem: async (id: string) => {
    const response = await api.get(`/history/${id}`);
    return response.data;
  },
  
  deleteHistory: async (id: string) => {
    const response = await api.delete(`/history/${id}`);
    return response.data;
  },
  
  clearHistory: async () => {
    const response = await api.delete('/history');
    return response.data;
  },
};

// PPT 生成 API
export const pptApi = {
  regenerateSlide: async (data: {
    slide: any;
    style_type: string;
    style_id: string;
    template_url?: string;
    extra_requirements?: string;
    outline?: any;
  }) => {
    const response = await api.post('/ppt/regenerate-slide', data);
    return response.data;
  },
};

// 文字绘境 API
export const articleApi = {
  // 获取文章类型列表
  getTypes: async () => {
    const response = await api.get('/article/types');
    return response.data;
  },
  
  // 获取视觉风格列表
  getStyles: async () => {
    const response = await api.get('/article/styles');
    return response.data;
  },
  
  // 分析文章
  analyze: async (content: string, userRequirement: string, imageCount: number, imageSize: string = '1:1') => {
    const response = await api.post('/article/analyze', {
      content,
      user_requirement: userRequirement,
      image_count: imageCount,
      image_size: imageSize,
    });
    return response.data;
  },
  
  // 同步生成图片
  generateSync: async (unifiedContext: any, imageSlots: any[]) => {
    const response = await api.post('/article/generate-sync', {
      unified_context: unifiedContext,
      image_slots: imageSlots,
    });
    return response.data;
  },
  
  // 导出 ZIP
  exportZip: async (title: string, images: Array<{url: string, scene_name: string, index: number, content_summary?: string}>) => {
    const response = await api.post('/article/export/zip', {
      title,
      images,
    });
    return response.data;
  },
  
  // 导出 PDF
  exportPdf: async (title: string, images: Array<{url: string, scene_name: string, index: number, content_summary?: string}>) => {
    const response = await api.post('/article/export/pdf', {
      title,
      images,
    });
    return response.data;
  },
  
  // 导出微信长图（纯图片）
  exportWechat: async (title: string, images: Array<{url: string, scene_name: string, index: number, content_summary?: string}>, mode: string = 'images_only') => {
    const response = await api.post('/article/export/wechat', {
      title,
      images,
      mode,
    });
    return response.data;
  },
  
  // 导出分格漫画
  exportComic: async (title: string, images: Array<{url: string, scene_name: string, index: number, content_summary?: string}>, layout: string = '2x2') => {
    const response = await api.post('/article/export/comic', {
      title,
      images,
      layout,
    });
    return response.data;
  },
  
  // 导出小红书笔记
  exportXiaohongshu: async (title: string, images: Array<{url: string, scene_name: string, index: number, content_summary?: string}>) => {
    const response = await api.post('/article/export/xiaohongshu', {
      title,
      images,
    });
    return response.data;
  },
};

// 内容生成 API（独立接口）
export const contentApi = {
  generateNewsCover: async (content: string, styleId: string, templateId?: string) => {
    const response = await api.post('/generate/news-cover', {
      content,
      style_id: styleId,
      template_id: templateId || null,
    });
    return response.data;
  },
  
  generateSocialPoster: async (content: string, styleId: string, templateId?: string) => {
    const response = await api.post('/generate/social-poster', {
      content,
      style_id: styleId,
      template_id: templateId || null,
    });
    return response.data;
  },
  
  generateVideoCover: async (content: string, styleId: string, templateId?: string) => {
    const response = await api.post('/generate/video-cover', {
      content,
      style_id: styleId,
      template_id: templateId || null,
    });
    return response.data;
  },
  
  generateArticleImage: async (content: string, styleId: string, templateId?: string) => {
    const response = await api.post('/generate/article-image', {
      content,
      style_id: styleId,
      template_id: templateId || null,
    });
    return response.data;
  },
};

export default api;
