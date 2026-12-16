export interface Attachment {
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_type: 'user' | 'admin' | 'acompanhante';
  message: string;
  type: 'text' | 'image' | 'file' | 'audio';
  is_read: boolean;
  is_deleted: boolean;
  created_at: string;
  read_at?: string;
  attachments?: Attachment[];
}

export interface Conversation {
  id: string;
  other_user: {
    id: string;
    name: string;
    avatar: string;
    type: 'user' | 'admin' | 'acompanhante';
    online?: boolean;
    city?: string;
    state?: string;
    rating?: number;
    is_verified?: boolean;
  };
  last_message: string;
  last_message_at: string;
  unread_count: number;
  is_blocked: boolean;
}

export interface Ticket {
  id: string;
  user_id: string;
  admin_id?: string;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  created_at: string;
  updated_at: string;
  closed_at?: string;
  user_name?: string;
  user_email?: string;
  unread_count?: number;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_name: string;
  sender_type: 'user' | 'admin';
  message: string;
  is_internal: boolean;
  is_read: boolean;
  created_at: string;
}
