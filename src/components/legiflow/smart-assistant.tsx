'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { processQuery, ChatMessage } from '@/lib/assistant-logic';
import { postJson } from '@/lib/client-api';
import ReactMarkdown from 'react-markdown';

const SUGGESTIONS = [
  'Show my pending cases',
  'Upcoming hearings',
  'Recent documents',
  'What makes an NDA high risk?',
];

const markdownComponents = {
  p: ({ node: _node, ...props }: any) => (
    <p className="mb-2 last:mb-0" {...props} />
  ),
  ul: ({ node: _node, ...props }: any) => (
    <ul className="pl-4 mb-2 space-y-1 list-disc" {...props} />
  ),
  li: ({ node: _node, ...props }: any) => (
    <li className="marker:text-muted-foreground" {...props} />
  ),
  strong: ({ node: _node, ...props }: any) => (
    <strong className="font-semibold text-foreground" {...props} />
  ),
};

export function SmartAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, isOpen]);

  const toggleChat = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next && messages.length === 0) {
        setMessages([
          {
            id: Date.now().toString(),
            role: 'assistant',
            content:
              "Hello! I'm your LegiFlow Smart Assistant. Ask me about your tracked cases, legal terms, or how to analyze an agreement.",
            timestamp: new Date(),
          },
        ]);
      }
      return next;
    });
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content:
          "Chat cleared. How can I help you with your legal documents or cases today?",
        timestamp: new Date(),
      },
    ]);
  };

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInputValue('');
    setIsTyping(true);

    try {
      const apiRes = await postJson<{ reply: string | null; fallback: boolean }>(
        '/api/assistant',
        {
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }
      );

      const responseContent =
        apiRes.reply || (await processQuery(trimmed, nextHistory));

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      const fallbackReply = await processQuery(trimmed, nextHistory);
      const isGenericFallback = fallbackReply.startsWith(
        "I'm not entirely sure how to help with that yet."
      );
      const errorNote =
        err instanceof Error ? err.message : 'AI Assistant request failed.';
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: isGenericFallback ? `**AI Assistant Error:** ${errorNote}` : fallbackReply,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleSend(inputValue);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <Card className="w-[calc(100vw-2rem)] sm:w-[380px] h-[550px] max-h-[80vh] mb-4 shadow-2xl flex flex-col animate-in slide-in-from-bottom-5 fade-in duration-300 border-primary/20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 overflow-hidden">
          <CardHeader className="p-4 border-b bg-muted/40 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Smart Assistant
                </CardTitle>
                <p className="text-xs text-muted-foreground leading-none">
                  Always here to help
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-muted"
                onClick={handleResetChat}
                aria-label="Reset chat"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-muted"
                onClick={toggleChat}
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>

          <div
            className="flex-1 overflow-y-auto p-4 space-y-4"
            ref={scrollRef}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                } max-w-full space-y-1`}
              >
                <div
                  className={`flex items-end gap-2 max-w-[85%] ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted border text-foreground'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="w-3 h-3" />
                    ) : (
                      <Bot className="w-3 h-3" />
                    )}
                  </div>

                  <div
                    className={`p-3 rounded-2xl text-sm ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-muted/80 text-foreground border rounded-bl-sm prose prose-sm dark:prose-invert max-w-none'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      msg.content
                    ) : (
                      <ReactMarkdown components={markdownComponents}>
                        {msg.content}
                      </ReactMarkdown>
                    )}
                  </div>
                </div>
                <span className="text-[10px] text-muted-foreground px-8">
                  {msg.timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}

            {isTyping && (
              <div className="flex flex-col items-start space-y-1">
                <div className="flex items-end gap-2 flex-row">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-muted border text-foreground flex items-center justify-center">
                    <Bot className="w-3 h-3" />
                  </div>
                  <div className="p-4 rounded-2xl rounded-bl-sm bg-muted/80 flex gap-1 items-center h-[42px]">
                    <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce"></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 border-t bg-card/50">
            {messages.length < 3 && (
              <div
                className="flex flex-nowrap overflow-x-auto gap-2 pb-3 mb-1 scrollbar-hide"
                style={{ scrollbarWidth: 'none' }}
              >
                {SUGGESTIONS.map((sug, i) => (
                  <button
                    key={i}
                    onClick={() => void handleSend(sug)}
                    className="whitespace-nowrap px-3 py-1.5 bg-secondary/50 hover:bg-secondary text-secondary-foreground text-[11px] rounded-full transition-colors border border-border/50 font-medium"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Input
                placeholder="Type a message..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isTyping}
                className="flex-1 rounded-full bg-background border-border/60 focus-visible:ring-1 focus-visible:ring-primary/50 placeholder:text-muted-foreground/70"
              />
              <Button
                onClick={() => void handleSend(inputValue)}
                disabled={!inputValue.trim() || isTyping}
                size="icon"
                className="rounded-full shadow-sm shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Button
        size="icon"
        onClick={toggleChat}
        aria-label={isOpen ? 'Close Smart Assistant' : 'Open Smart Assistant'}
        className={`h-14 w-14 rounded-full shadow-xl transition-all duration-300 ${
          isOpen
            ? 'bg-muted text-foreground hover:bg-muted/80'
            : 'bg-primary hover:bg-primary/90 hover:scale-105'
        } flex items-center justify-center`}
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageSquare className="w-6 h-6" />
        )}
      </Button>
    </div>
  );
}
