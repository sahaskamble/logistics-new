'use client';

import { useState, useEffect } from 'react';
import { useChatContext } from '@/contexts/ChatContext';
import { ChatList } from '@/components/chat/ChatList';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { Button } from '@/components/ui/button';
import { MessageSquarePlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function ChatPage() {
  const { sessions, loading, activeChatId, setActiveChatId, createChatSession } = useChatContext();
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [newChatData, setNewChatData] = useState({
    subject: '',
    message: '',
  });
  const [creating, setCreating] = useState(false);
  const [activeSession, setActiveSession] = useState(null);

  // Get active session details
  useEffect(() => {
    if (activeChatId) {
      const session = sessions.find(s => s.id === activeChatId);
      setActiveSession(session || null);
    } else {
      setActiveSession(null);
    }
  }, [activeChatId, sessions]);

  const handleCreateChat = async () => {
    if (!newChatData.subject.trim()) {
      toast.error('Please enter a subject');
      return;
    }

    setCreating(true);
    try {
      const sessionData = {
        subject: newChatData.subject,
        status: 'Open',
        // You can add initial message or other fields as needed
      };

      const newSession = await createChatSession(sessionData);
      if (newSession) {
        setActiveChatId(newSession.id);
      }
      setShowNewChatDialog(false);
      setNewChatData({ subject: '', message: '' });
      toast.success('Chat session created');
    } catch (error) {
      console.error('Error creating chat:', error);
      toast.error('Failed to create chat session');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between p-4 border-b">
        <h1 className="text-2xl font-bold">Messages</h1>
        <Button onClick={() => setShowNewChatDialog(true)}>
          <MessageSquarePlus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Chat List - Left Side */}
        <div className="w-80 border-r flex flex-col">
          <ChatList />
        </div>

        {/* Chat Window - Right Side */}
        <div className="flex-1 flex flex-col">
          {activeChatId && activeSession ? (
            <ChatWindow chatId={activeChatId} session={activeSession} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              Select a chat to start messaging
            </div>
          )}
        </div>
      </div>

      {/* New Chat Dialog */}
      <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start New Chat</DialogTitle>
            <DialogDescription>
              Create a new chat session to start a conversation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={newChatData.subject}
                onChange={(e) => setNewChatData({ ...newChatData, subject: e.target.value })}
                placeholder="Enter chat subject..."
                disabled={creating}
              />
            </div>
            <div>
              <Label htmlFor="message">Initial Message (Optional)</Label>
              <Textarea
                id="message"
                value={newChatData.message}
                onChange={(e) => setNewChatData({ ...newChatData, message: e.target.value })}
                placeholder="Type your message..."
                rows={4}
                disabled={creating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewChatDialog(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={handleCreateChat} disabled={creating}>
              {creating ? 'Creating...' : 'Create Chat'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

