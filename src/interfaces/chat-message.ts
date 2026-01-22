export type MessageContent = string | Array<{ type: string; text?: string; image_url?: { url: string; detail?: string } }>;

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  // 關鍵：必須支援 string (純文字) 或 any[] (圖片模式)
  content: string | any[]; 
  name?: string;
  userId?: string;
}
