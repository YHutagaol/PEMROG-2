'use client';

import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  X,
  Search,
  ArrowLeft,
  Send,
  MessageCircle,
} from 'lucide-react';
import {getMemberAvatarUrl} from '@/lib/class-logic';
import type {ClassMember, DirectMessage} from '@/lib/types';

interface DirectChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  members: ClassMember[];
  activeMember: ClassMember;
  directMessages: DirectMessage[];
  onSendMessage: (receiverId: string, content: string) => Promise<void>;
  onMarkRead: (peerId: string) => Promise<void>;
}

export function DirectChatDrawer({
  isOpen,
  onClose,
  members,
  activeMember,
  directMessages,
  onSendMessage,
  onMarkRead,
}: DirectChatDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const otherMembers = members.filter((m) => m.id !== activeMember.id);
  const filteredMembers = otherMembers.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.nim.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.jabatan.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedPeer = otherMembers.find((m) => m.id === selectedPeerId) || null;

  const conversationMessages = selectedPeer
    ? directMessages.filter(
        (dm) =>
          (dm.senderId === activeMember.id && dm.receiverId === selectedPeer.id) ||
          (dm.senderId === selectedPeer.id && dm.receiverId === activeMember.id)
      )
    : [];

  const handleSelectPeer = (peerId: string) => {
    setSelectedPeerId(peerId);
    void onMarkRead(peerId);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeer || !draft.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(selectedPeer.id, draft.trim());
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px]"
          />

          {/* Right-Side Drawer */}
          <motion.aside
            aria-label="Chat Japri Anggota & Pengurus"
            initial={{x: '100%'}}
            animate={{x: 0}}
            exit={{x: '100%'}}
            transition={{duration: 0.28, ease: [0.22, 1, 0.36, 1]}}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-xs sm:w-80 bg-white shadow-2xl border-l border-slate-200 flex flex-col"
          >
        {!selectedPeer ? (
          <>
            {/* Search & Close Header */}
            <div className="p-3.5 border-b border-slate-200 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari anggota / pengurus..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup chat"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Member List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                  <MessageCircle className="w-7 h-7 mx-auto text-slate-300" />
                  <p>
                    {otherMembers.length === 0
                      ? 'Belum ada anggota atau pengurus lain yang terdaftar.'
                      : 'Anggota tidak ditemukan.'}
                  </p>
                </div>
              ) : (
                filteredMembers.map((peer) => {
                  const unreadCount = directMessages.filter(
                    (dm) =>
                      dm.senderId === peer.id &&
                      dm.receiverId === activeMember.id &&
                      !dm.read
                  ).length;

                  const peerMsgs = directMessages.filter(
                    (dm) =>
                      (dm.senderId === activeMember.id &&
                        dm.receiverId === peer.id) ||
                      (dm.senderId === peer.id &&
                        dm.receiverId === activeMember.id)
                  );
                  const lastMsg = peerMsgs[peerMsgs.length - 1];

                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => handleSelectPeer(peer.id)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#f6f7fb] transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={getMemberAvatarUrl(peer.id)}
                          alt={peer.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#29344a] truncate">
                            {peer.name}
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              lastMsg
                                ? 'text-slate-500'
                                : peer.role === 'pengurus'
                                  ? 'text-[#1aa88a] font-medium'
                                  : 'text-slate-400'
                            }`}
                          >
                            {lastMsg ? lastMsg.content : peer.jabatan}
                          </div>
                        </div>
                      </div>

                      {unreadCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-[#4099ff] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <>
            {/* 1-on-1 Chat Header */}
            <div className="px-3.5 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-[#f6f7fb]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedPeerId(null)}
                  aria-label="Kembali ke daftar chat"
                  className="p-1.5 text-slate-600 hover:text-[#4099ff] hover:bg-white rounded-md cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <img
                  src={getMemberAvatarUrl(selectedPeer.id)}
                  alt={selectedPeer.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#29344a] truncate">
                    {selectedPeer.name}
                  </div>
                  <div className="text-[10px] text-[#1aa88a] font-medium truncate">
                    {selectedPeer.jabatan} · {selectedPeer.nim}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup chat"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-white">
              {conversationMessages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Mulai percakapan japri dengan {selectedPeer.name}.
                </div>
              ) : (
                conversationMessages.map((msg) => {
                  const isMine = msg.senderId === activeMember.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[82%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#4099ff] text-white rounded-br-xs'
                            : 'bg-slate-100 text-[#222222] rounded-bl-xs'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5 px-1">
                        {msg.createdAt}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Message Input */}
            <form
              onSubmit={handleSend}
              className="p-3 border-t border-slate-200 bg-[#f6f7fb] flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pesan..."
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4099ff]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="p-2 rounded-md bg-[#4099ff] hover:bg-[#2b87f3] text-white disabled:opacity-50 cursor-pointer"
                aria-label="Kirim pesan"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </>
        )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
