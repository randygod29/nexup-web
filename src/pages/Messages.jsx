import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44, supabase } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NotificationService } from "@/services/NotificationService";
import { TipsCarousel } from "@/components/OnboardingTips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  MessageSquare,
  Send,
  Paperclip,
  Search,
  MoreVertical,
  Check,
  CheckCheck,
  Clock,
  ArrowLeft,
  Image,
  File,
  X,
  Smile,
  Pin,
  PinOff,
  Reply,
  Trash2,
  Edit2,
  Download,
  Loader2,
  Archive,
  BellOff,
  Bell
} from "lucide-react";

// Emojis completos organizados por categoría (estilo WhatsApp/Telegram)
const EMOJI_CATEGORIES = [
  {
    label: "😊 Caritas",
    emojis: ["😀","😃","😄","😁","😆","😅","🤣","😂","🙂","🙃","😉","😊","😇","🥰","😍","🤩","😘","😗","😚","😙","🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🤫","🤔","🤐","🤨","😐","😑","😶","😏","😒","🙄","😬","🤥","😌","😔","😪","🤤","😴","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥳","🥸","😎","🤓","🧐","😕","😟","🙁","☹️","😮","😯","😲","😳","🥺","😦","😧","😨","😰","😥","😢","😭","😱","😖","😣","😞","😓","😩","😫","🥱","😤","😡","😠","🤬","😈","👿","💀","☠️","💩","🤡","👹","👺","👻","👽","👾","🤖"]
  },
  {
    label: "👋 Gestos",
    emojis: ["👋","🤚","🖐️","✋","🖖","👌","🤌","🤏","✌️","🤞","🤟","🤘","🤙","👈","👉","👆","🖕","👇","☝️","👍","👎","✊","👊","🤛","🤜","👏","🙌","👐","🤲","🤝","🙏","✍️","💅","🤳","💪","🦾","🦿","🦵","🦶","👂","🦻","👃","🫀","🫁","🧠","🦷","🦴","👀","👁️","👅","👄","💋","🩸"]
  },
  {
    label: "❤️ Corazones",
    emojis: ["❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💔","❣️","💕","💞","💓","💗","💖","💘","💝","💟","☮️","✝️","☪️","🕉️","☸️","✡️","🔯","🕎","☯️","☦️","🛐","⛎","♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓","🆔","⚛️","🉑","☢️","☣️","📴","📳","🈶","🈚","🈸","🈺","🈷️","✴️","🆚"]
  },
  {
    label: "🎉 Celebración",
    emojis: ["🎉","🎊","🎈","🎁","🎀","🎗️","🎟️","🎫","🏆","🥇","🥈","🥉","🏅","🎖️","🏵️","🎪","🤹","🎭","🎨","🎬","🎤","🎧","🎼","🎹","🥁","🎷","🎺","🎸","🪕","🎻","🎲","♟️","🎯","🎳","🎮","🎰","🧩","🪅","🪆"]
  },
  {
    label: "🌟 Símbolos",
    emojis: ["⭐","🌟","✨","💫","⚡","🔥","💥","❄️","🌈","☀️","🌤️","⛅","🌥️","☁️","🌦️","🌧️","⛈️","🌩️","🌨️","❄️","☃️","⛄","💧","💦","🌊","🌀","🌁","🌫️","🌬️","🌪️","🌈","💎","💯","✅","❌","⭕","🔴","🟠","🟡","🟢","🔵","🟣","⚫","⚪","🟤","🔺","🔻","🔷","🔶","🔹","🔸","▪️","▫️","◾","◽","◼️","◻️","⬛","⬜"]
  },
  {
    label: "💼 Trabajo",
    emojis: ["💼","📁","📂","🗂️","📋","📊","📈","📉","📝","✏️","🖊️","🖋️","📌","📍","📎","🖇️","✂️","🗃️","🗄️","🗑️","🔒","🔓","🔑","🗝️","🔨","⚒️","🛠️","🔧","🔩","⚙️","💡","🔦","🕯️","🖥️","💻","⌨️","🖱️","🖨️","📱","📲","☎️","📞","📟","📠","📡","🔋","🔌","💾","💿","📀","📷","📸","📹","📽️","🎥","📺","📻","🧭","⌚","⏱️","⏲️","⏰","⌛","⏳","📅","📆","🗓️"]
  },
];

const EMOJI_CATEGORY_ICONS = ["😊","👋","❤️","🎉","🌟","💼"];

// Componente para el indicador de escritura
function TypingIndicator({ isTyping, userName }) {
  if (!isTyping) return null;
  
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-slate-500">
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span>{userName || 'Usuario'} está escribiendo...</span>
    </div>
  );
}

// Componente para mostrar adjuntos
function AttachmentPreview({ attachment, onRemove, isPreview = false }) {
  const isImage = attachment.type?.startsWith('image/') || 
                  ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(attachment.name?.split('.').pop()?.toLowerCase());

  return (
    <div className={`relative group ${isPreview ? 'w-20 h-20' : 'max-w-xs'}`}>
      {isImage ? (
        <div className="relative">
          <img 
            src={attachment.url || URL.createObjectURL(attachment)} 
            alt={attachment.name}
            className={`rounded-lg object-cover ${isPreview ? 'w-20 h-20' : 'max-w-full max-h-60'}`}
          />
          {isPreview && onRemove && (
            <button
              onClick={onRemove}
              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : (
        <div className={`flex items-center gap-2 p-3 bg-slate-100 rounded-lg ${isPreview ? 'w-20 h-20 flex-col justify-center' : ''}`}>
          <File className={`text-slate-500 ${isPreview ? 'w-6 h-6' : 'w-8 h-8'}`} />
          {!isPreview && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700 truncate">{attachment.name}</p>
              <p className="text-xs text-slate-500">{(attachment.size / 1024).toFixed(1)} KB</p>
            </div>
          )}
          {!isPreview && attachment.url && (
            <a href={attachment.url} download className="p-1 hover:bg-slate-200 rounded">
              <Download className="w-4 h-4 text-slate-600" />
            </a>
          )}
          {isPreview && onRemove && (
            <button
              onClick={onRemove}
              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Componente para las reacciones de un mensaje
function MessageReactions({ reactions, onReact, messageId, userEmail }) {
  // Agrupar reacciones por emoji
  const groupedReactions = reactions.reduce((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = [];
    acc[r.emoji].push(r);
    return acc;
  }, {});

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {Object.entries(groupedReactions).map(([emoji, users]) => {
        const hasReacted = users.some(u => u.user_email === userEmail);
        return (
          <button
            key={emoji}
            onClick={() => onReact(messageId, emoji)}
            className={`
              flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all
              ${hasReacted 
                ? 'bg-blue-100 border border-blue-300' 
                : 'bg-slate-100 hover:bg-slate-200 border border-transparent'
              }
            `}
          >
            <span>{emoji}</span>
            <span className={hasReacted ? 'text-blue-700' : 'text-slate-600'}>{users.length}</span>
          </button>
        );
      })}
    </div>
  );
}

// Componente para un mensaje individual
function MessageBubble({ 
  message, 
  isOwn, 
  reactions = [], 
  onReact, 
  onPin, 
  onReply, 
  onDelete,
  userEmail,
  showReplyPreview = false,
  msgId
}) {
  const [showActions, setShowActions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  return (
    <div
      id={msgId}
      className={`group flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowEmojiPicker(false); }}
    >
      <div className={`relative max-w-[75%] ${isOwn ? 'order-2' : ''}`}>
        {/* Reply preview */}
        {message.reply_to_content && (
          <div className={`
            mb-1 px-3 py-1 rounded-lg text-xs border-l-2
            ${isOwn ? 'bg-blue-400/20 border-blue-300' : 'bg-slate-100 border-slate-300'}
          `}>
            <p className="font-medium text-slate-600">{message.reply_to_sender}</p>
            <p className="text-slate-500 truncate">{message.reply_to_content}</p>
          </div>
        )}

        {/* Pinned indicator */}
        {message.pinned && (
          <div className="flex items-center gap-1 text-xs text-amber-600 mb-1">
            <Pin className="w-3 h-3" />
            <span>Mensaje fijado</span>
          </div>
        )}

        {/* Message bubble */}
        <div
          className={`
            rounded-2xl px-4 py-2 relative
            ${isOwn
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-white text-slate-900 rounded-bl-sm shadow-sm border border-slate-100'
            }
          `}
        >
          {/* Attachments */}
          {message.attachments?.length > 0 && (
            <div className="mb-2 space-y-2">
              {message.attachments.map((att, i) => (
                <AttachmentPreview key={i} attachment={att} />
              ))}
            </div>
          )}

          {/* Content */}
          {message.content && (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}

          {/* Edited indicator */}
          {message.edited && (
            <span className={`text-xs ${isOwn ? 'text-blue-200' : 'text-slate-400'}`}>
              (editado)
            </span>
          )}
        </div>

        {/* Message info */}
        <div className={`flex items-center gap-1 mt-1 text-xs text-slate-500 ${isOwn ? 'justify-end' : ''}`}>
          <span>{format(new Date(message.created_date), 'HH:mm')}</span>
          {isOwn && (
            message.read ? (
              <CheckCheck className="w-4 h-4 text-blue-500" />
            ) : message.delivered_at ? (
              <CheckCheck className="w-4 h-4 text-slate-400" />
            ) : (
              <Check className="w-4 h-4 text-slate-400" />
            )
          )}
        </div>

        {/* Reactions */}
        {reactions.length > 0 && (
          <MessageReactions 
            reactions={reactions} 
            onReact={onReact} 
            messageId={message.id}
            userEmail={userEmail}
          />
        )}

        {/* Action buttons - hover en desktop, botón visible en mobile */}
        <div className={`
          absolute top-0 flex items-center gap-1 bg-white rounded-lg shadow-lg border border-slate-200 p-1
          ${isOwn ? 'left-0 -translate-x-full -ml-2' : 'right-0 translate-x-full ml-2'}
          ${showActions ? 'flex' : 'hidden'} md:group-hover:flex
        `}>
          {/* Emoji reaction */}
          <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
            <PopoverTrigger asChild>
              <button className="p-1.5 hover:bg-slate-100 rounded">
                <Smile className="w-4 h-4 text-slate-500" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-2" side="top">
              <div className="flex gap-1">
                {["👍","❤️","😂","😮","😢","🎉","🔥","👏"].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => { onReact(message.id, emoji); setShowEmojiPicker(false); setShowActions(false); }}
                    className="p-1 hover:bg-slate-100 rounded text-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Reply */}
          <button 
            onClick={() => { onReply(message); setShowActions(false); }}
            className="p-1.5 hover:bg-slate-100 rounded"
          >
            <Reply className="w-4 h-4 text-slate-500" />
          </button>

          {/* Pin/Unpin */}
          <button 
            onClick={() => { onPin(message.id, !message.pinned); setShowActions(false); }}
            className="p-1.5 hover:bg-slate-100 rounded"
          >
            {message.pinned ? (
              <PinOff className="w-4 h-4 text-amber-500" />
            ) : (
              <Pin className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {/* More options */}
          {isOwn && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1.5 hover:bg-slate-100 rounded">
                  <MoreVertical className="w-4 h-4 text-slate-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={isOwn ? "start" : "end"}>
                <DropdownMenuItem onClick={() => { onDelete(message.id); setShowActions(false); }}>
                  <Trash2 className="w-4 h-4 mr-2 text-red-500" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Botón de acciones visible en mobile (tap para mostrar) */}
        <button
          className="md:hidden absolute top-1 opacity-0 group-hover:opacity-100 transition-opacity
            bg-white rounded-full shadow border border-slate-200 p-0.5
            ${isOwn ? '-left-6' : '-right-6'}"
          style={{ [isOwn ? 'left' : 'right']: '-1.5rem' }}
          onClick={() => setShowActions(v => !v)}
        >
          <MoreVertical className="w-3.5 h-3.5 text-slate-500" />
        </button>
      </div>
    </div>
  );
}

function EmojiPicker({ onSelect }) {
  const [activeCat, setActiveCat] = React.useState(0);
  return (
    <div className="mb-3 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
      <div className="flex border-b border-slate-200 bg-slate-50">
        {EMOJI_CATEGORY_ICONS.map((icon, i) => (
          <button
            key={i}
            onClick={() => setActiveCat(i)}
            className={`flex-1 py-2 text-lg transition-colors hover:bg-slate-200 ${activeCat === i ? 'bg-white border-b-2 border-blue-500' : ''}`}
            title={EMOJI_CATEGORIES[i].label}
          >
            {icon}
          </button>
        ))}
      </div>
      <div className="p-2 h-48 overflow-y-auto">
        <p className="text-xs text-slate-400 mb-2 px-1">{EMOJI_CATEGORIES[activeCat].label}</p>
        <div className="grid grid-cols-10 gap-0.5">
          {EMOJI_CATEGORIES[activeCat].emojis.map(e => (
            <button
              key={e}
              onClick={() => onSelect(e)}
              className="p-1 hover:bg-slate-100 rounded text-xl leading-none transition-colors"
            >
              {e}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [showInputEmoji, setShowInputEmoji] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  // Cargar tareas para mostrar título en lugar de UUID
  const { data: allTasks = [] } = useQuery({
    queryKey: ['allTasksTitles'],
    queryFn: () => base44.entities.Task.list(),
    enabled: !!user?.email,
  });

  const getTaskTitle = (taskId) => {
    if (!taskId) return null;
    const task = allTasks.find(t => t.id === taskId);
    return task?.title || null;
  };

  const { data: allMessages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['allMessages', user?.email],
    queryFn: async () => {
      const sent = await base44.entities.Message.filter({ sender_email: user?.email }, '-created_date');
      const received = await base44.entities.Message.filter({ recipient_email: user?.email }, '-created_date');
      return [...sent, ...received].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    },
    enabled: !!user?.email,
    refetchInterval: 5000, // Refetch every 5 seconds for new messages
  });

  const { data: reactions = [] } = useQuery({
    queryKey: ['messageReactions', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return [];
      const messages = allMessages.filter(m => m.conversation_id === selectedConversation);
      if (messages.length === 0) return [];
      const messageIds = messages.map(m => m.id);
      // Una sola query usando IN en lugar de un loop de N requests
      try {
        const { data, error } = await supabase
          .from('message_reactions')
          .select('*')
          .in('message_id', messageIds);
        if (error) return [];
        return data || [];
      } catch (e) {
        return [];
      }
    },
    enabled: !!selectedConversation && allMessages.length > 0,
    refetchInterval: 5000,
  });

  // Group messages by conversation
  const conversations = React.useMemo(() => {
    const convMap = new Map();
    
    allMessages.forEach(msg => {
      const convId = msg.conversation_id;
      if (!convMap.has(convId)) {
        const otherEmail = msg.sender_email === user?.email ? msg.recipient_email : msg.sender_email;
        const otherName = msg.sender_email === user?.email ? msg.recipient_name || 'Usuario' : msg.sender_name;
        convMap.set(convId, {
          id: convId,
          task_id: msg.task_id,
          otherEmail,
          otherName,
          lastMessage: msg,
          messages: [],
          unreadCount: 0,
          pinnedMessages: []
        });
      }
      const conv = convMap.get(convId);
      conv.messages.push(msg);
      if (!msg.read && msg.recipient_email === user?.email) {
        conv.unreadCount++;
      }
      if (msg.pinned) {
        conv.pinnedMessages.push(msg);
      }
    });

    // Sort messages within each conversation
    convMap.forEach(conv => {
      conv.messages.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    });

    return Array.from(convMap.values()).sort((a, b) => 
      new Date(b.lastMessage?.created_date) - new Date(a.lastMessage?.created_date)
    );
  }, [allMessages, user?.email]);

  const filteredConversations = conversations.filter(conv =>
    conv.otherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lastMessage?.content?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentConversation = conversations.find(c => c.id === selectedConversation);

  // Auto-seleccionar conversación si viene ?with=EMAIL en la URL
  useEffect(() => {
    const withEmail = searchParams.get('with');
    const withConvId = searchParams.get('conv');
    if (!withEmail && !withConvId) return;
    if (conversations.length === 0) return;

    if (withConvId) {
      setSelectedConversation(withConvId);
      return;
    }

    if (withEmail) {
      const found = conversations.find(c => c.otherEmail === withEmail);
      if (found) {
        setSelectedConversation(found.id);
      }
    }
  }, [searchParams, conversations]);

  // Mark messages as read when opening conversation
  useEffect(() => {
    if (currentConversation && currentConversation.unreadCount > 0) {
      currentConversation.messages
        .filter(m => !m.read && m.recipient_email === user?.email)
        .forEach(m => {
          base44.entities.Message.update(m.id, { read: true, delivered_at: new Date().toISOString() });
        });
      queryClient.invalidateQueries({ queryKey: ['allMessages'] });
    }
  }, [selectedConversation]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      const result = await base44.entities.Message.create(messageData);
      
      // Enviar notificación al destinatario (solo si no es uno mismo)
      if (messageData.recipient_email && messageData.recipient_email !== user.email) {
        try {
          await NotificationService.newMessage(
            messageData.recipient_email,
            messageData.sender_name || user.full_name,
            messageData.content || 'Nuevo mensaje',
            messageData.conversation_id
          );
        } catch (error) {
          console.error('Error enviando notificación de mensaje:', error);
        }
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMessages'] });
      setNewMessage('');
      setAttachments([]);
      setReplyingTo(null);
    },
  });

  // React to message mutation
  const reactMutation = useMutation({
    mutationFn: async ({ messageId, emoji }) => {
      // Check if reaction exists
      const existing = reactions.find(
        r => r.message_id === messageId && r.user_email === user.email && r.emoji === emoji
      );
      
      if (existing) {
        // Remove reaction
        return base44.entities.MessageReaction.delete(existing.id);
      } else {
        // Add reaction
        return base44.entities.MessageReaction.create({
          message_id: messageId,
          user_email: user.email,
          user_name: user.full_name,
          emoji
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messageReactions'] });
    },
  });

  // Pin message mutation
  const pinMutation = useMutation({
    mutationFn: async ({ messageId, pinned }) => {
      return base44.entities.Message.update(messageId, {
        pinned,
        pinned_at: pinned ? new Date().toISOString() : null,
        pinned_by: pinned ? user.email : null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMessages'] });
    },
  });

  // Delete message mutation
  const deleteMutation = useMutation({
    mutationFn: async (messageId) => {
      return base44.entities.Message.delete(messageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMessages'] });
    },
  });

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && attachments.length === 0) || !currentConversation) return;

    // Subir archivos a Supabase Storage si hay adjuntos
    let uploadedFiles = [];
    if (attachments.length > 0) {
      setIsUploading(true);
      for (const file of attachments) {
        if (file.url) {
          uploadedFiles.push({ name: file.name, url: file.url, type: file.type, size: file.size });
          continue;
        }
        try {
          const fileName = `messages/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const { error } = await supabase.storage.from('task-files').upload(fileName, file, { upsert: true });
          if (!error) {
            const { data: urlData } = supabase.storage.from('task-files').getPublicUrl(fileName);
            uploadedFiles.push({ name: file.name, url: urlData.publicUrl, type: file.type, size: file.size });
          }
        } catch (e) {
          console.error('Error subiendo archivo:', e);
        }
      }
      setIsUploading(false);
    }

    const messageData = {
      conversation_id: currentConversation.id,
      task_id: currentConversation.task_id,
      sender_email: user.email,
      sender_name: user.full_name,
      sender_type: 'performer',
      recipient_email: currentConversation.otherEmail,
      content: newMessage,
      read: false,
      message_type: uploadedFiles.length > 0 ? (uploadedFiles[0].type?.startsWith('image/') ? 'image' : 'file') : 'text',
      attachments: uploadedFiles,
    };

    if (replyingTo) {
      messageData.reply_to_id = replyingTo.id;
      messageData.reply_to_content = replyingTo.content?.substring(0, 100);
      messageData.reply_to_sender = replyingTo.sender_name;
    }

    sendMessageMutation.mutate(messageData);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleReact = (messageId, emoji) => {
    reactMutation.mutate({ messageId, emoji });
  };

  const handlePin = (messageId, pinned) => {
    pinMutation.mutate({ messageId, pinned });
  };

  const handleReply = (message) => {
    setReplyingTo(message);
  };

  const handleDelete = (messageId) => {
    if (confirm('¿Eliminar este mensaje?')) {
      deleteMutation.mutate(messageId);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = allMessages.filter(m => 
        m.content?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSearchResults(results.slice(0, 20));
    } finally {
      setIsSearching(false);
    }
  };

  // Typing indicator
  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    
    // Send typing indicator
    if (!isTyping) {
      setIsTyping(true);
      // In a real app, send to server/realtime
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds of no input
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 2000);
  };

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConversation?.messages]);

  const formatMessageDate = (date) => {
    const d = new Date(date);
    if (isToday(d)) return format(d, 'HH:mm');
    if (isYesterday(d)) return 'Ayer';
    return format(d, 'd MMM', { locale: es });
  };

  const formatDateDivider = (date) => {
    const d = new Date(date);
    if (isToday(d)) return 'Hoy';
    if (isYesterday(d)) return 'Ayer';
    return format(d, "EEEE, d 'de' MMMM", { locale: es });
  };

  // Group messages by date
  const groupMessagesByDate = (messages) => {
    const groups = [];
    let currentDate = null;

    messages.forEach(msg => {
      const msgDate = format(new Date(msg.created_date), 'yyyy-MM-dd');
      if (msgDate !== currentDate) {
        currentDate = msgDate;
        groups.push({ type: 'date', date: msg.created_date });
      }
      groups.push({ type: 'message', message: msg });
    });

    return groups;
  };

  if (userLoading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para ver tus mensajes</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex">
      {/* Conversation List */}
      <div className={`w-full md:w-80 lg:w-96 border-r border-slate-200 flex flex-col bg-white ${
        selectedConversation ? 'hidden md:flex' : 'flex'
      }`}>
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900">Mensajes</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSearchDialog(true)}
            >
              <Search className="w-5 h-5" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar conversaciones..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          {messagesLoading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24 mb-2" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-4">
              <TipsCarousel context="messages" />
              <div className="p-8 text-center">
                <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No hay conversaciones</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredConversations.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv.id)}
                  className={`w-full p-4 flex items-start gap-3 hover:bg-slate-50 transition-colors text-left ${
                    selectedConversation === conv.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white">
                      {conv.otherName?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-slate-900 truncate">
                        {conv.otherName || conv.otherEmail}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatMessageDate(conv.lastMessage?.created_date)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {conv.lastMessage?.attachments?.length > 0 && (
                        <Paperclip className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      )}
                      <p className="text-sm text-slate-600 truncate flex-1">
                        {conv.lastMessage?.sender_email === user.email && (
                          <span className="text-slate-400">Tú: </span>
                        )}
                        {conv.lastMessage?.content || 'ðŸ“Ž Archivo adjunto'}
                      </p>
                    </div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <Badge className="bg-blue-600 text-white min-w-[1.5rem] h-6 justify-center">
                      {conv.unreadCount}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Message Thread */}
      <div className={`flex-1 flex flex-col bg-slate-50 ${
        !selectedConversation ? 'hidden md:flex' : 'flex'
      }`}>
        {currentConversation ? (
          <>
            {/* Header */}
            <div className="p-4 bg-white border-b border-slate-200 flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-violet-500 text-white">
                  {currentConversation.otherName?.charAt(0) || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900">
                  {currentConversation.otherName || currentConversation.otherEmail}
                </h3>
                <p className="text-sm text-slate-500">
                  {currentConversation.task_id ? `Tarea: ${getTaskTitle(currentConversation.task_id) || currentConversation.task_id}` : 'Conversación directa'}
                </p>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setShowSearchDialog(true)}>
                    <Search className="w-4 h-4 mr-2" />
                    Buscar en conversación
                  </DropdownMenuItem>
                  {currentConversation.pinnedMessages.length > 0 && (
                    <DropdownMenuItem onClick={() => {
                      const pinned = currentConversation.pinnedMessages[0];
                      // Scroll al primer mensaje fijado
                      const el = document.getElementById(`msg-${pinned.id}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}>
                      <Pin className="w-4 h-4 mr-2" />
                      Ver mensaje fijado ({currentConversation.pinnedMessages.length})
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => navigate(`/performer/${currentConversation.otherEmail}`)}>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Ver perfil
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Pinned Messages Banner */}
            {currentConversation.pinnedMessages.length > 0 && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2">
                <Pin className="w-4 h-4 text-amber-600" />
                <span className="text-sm text-amber-800">
                  {currentConversation.pinnedMessages.length} mensaje(s) fijado(s)
                </span>
              </div>
            )}

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-1">
                {groupMessagesByDate(currentConversation.messages).map((item, i) => {
                  if (item.type === 'date') {
                    return (
                      <div key={`date-${i}`} className="flex items-center justify-center my-4">
                        <span className="px-3 py-1 bg-white rounded-full text-xs text-slate-500 shadow-sm">
                          {formatDateDivider(item.date)}
                        </span>
                      </div>
                    );
                  }

                  const msg = item.message;
                  const isOwn = msg.sender_email === user.email;
                  const msgReactions = reactions.filter(r => r.message_id === msg.id);

                  return (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isOwn={isOwn}
                      reactions={msgReactions}
                      onReact={handleReact}
                      onPin={handlePin}
                      onReply={handleReply}
                      onDelete={handleDelete}
                      userEmail={user.email}
                      msgId={`msg-${msg.id}`}
                    />
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Typing Indicator */}
              <TypingIndicator 
                isTyping={otherUserTyping} 
                userName={currentConversation.otherName} 
              />
            </ScrollArea>

            {/* Reply Preview */}
            {replyingTo && (
              <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex items-center gap-3">
                <div className="flex-1 border-l-2 border-blue-500 pl-3">
                  <p className="text-sm font-medium text-slate-700">
                    Respondiendo a {replyingTo.sender_name}
                  </p>
                  <p className="text-sm text-slate-500 truncate">{replyingTo.content}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setReplyingTo(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="px-4 py-2 bg-slate-100 border-t border-slate-200">
                <div className="flex gap-2 flex-wrap">
                  {attachments.map((att, i) => (
                    <AttachmentPreview 
                      key={i} 
                      attachment={att} 
                      isPreview={true}
                      onRemove={() => removeAttachment(i)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-4 bg-white border-t border-slate-200">
              {/* Emoji picker panel - se abre hacia arriba */}
              {showInputEmoji && (
                <EmojiPicker onSelect={(e) => { setNewMessage(prev => prev + e); setShowInputEmoji(false); }} />
              )}
              <div className="flex items-end gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  multiple
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                />
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  title="Adjuntar archivo"
                >
                  <Paperclip className="w-5 h-5 text-slate-500" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowInputEmoji(v => !v)}
                  title="Insertar emoji"
                  className={showInputEmoji ? 'text-blue-600' : ''}
                >
                  <Smile className="w-5 h-5 text-slate-500" />
                </Button>
                
                <div className="flex-1 relative">
                  <Input
                    placeholder="Escribe un mensaje..."
                    value={newMessage}
                    onChange={handleInputChange}
                    onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                    className="pr-10"
                  />
                </div>
                
                <Button
                  onClick={handleSendMessage}
                  disabled={(!newMessage.trim() && attachments.length === 0) || sendMessageMutation.isPending || isUploading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {(sendMessageMutation.isPending || isUploading) ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Selecciona una conversación
              </h3>
              <p className="text-slate-600">
                Elige una conversación de la lista para comenzar a chatear
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Search Dialog */}
      <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Buscar en mensajes</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Buscar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={isSearching}>
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
            
            <ScrollArea className="h-80">
              {searchResults.length === 0 ? (
                <p className="text-center text-slate-500 py-8">
                  {searchQuery ? 'No se encontraron resultados' : 'Escribe para buscar'}
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.map(msg => (
                    <button
                      key={msg.id}
                      onClick={() => {
                        setSelectedConversation(msg.conversation_id);
                        setShowSearchDialog(false);
                      }}
                      className="w-full p-3 text-left hover:bg-slate-50 rounded-lg"
                    >
                      <p className="text-sm font-medium text-slate-900">{msg.sender_name}</p>
                      <p className="text-sm text-slate-600 line-clamp-2">{msg.content}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {format(new Date(msg.created_date), 'd MMM yyyy, HH:mm')}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}