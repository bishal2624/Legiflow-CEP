'use client';

import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { AnswerContractQuestionOutput } from '@/ai/flows/answer-contract-questions';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, Send, User, Bot, FileText } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { postJson } from '@/lib/client-api';

interface QaViewProps {
  documentText: string;
}

interface Message {
  sender: 'user' | 'bot';
  content: React.ReactNode;
}

export function QaView({ documentText }: QaViewProps) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]);
  }, [documentText]);

  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector(
      'div[data-radix-scroll-area-viewport]'
    );
    if (viewport) {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isAnswering]);

  const handleAskQuestion = async () => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isAnswering) return;

    const userMessage: Message = {
      sender: 'user',
      content: <p>{trimmedQuestion}</p>,
    };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion('');
    setIsAnswering(true);

    try {
      const result = await postJson<AnswerContractQuestionOutput>(
        '/api/ai/qa',
        { contractText: documentText, question: trimmedQuestion }
      );
      const botMessage: Message = {
        sender: 'bot',
        content: <BotAnswer result={result} />,
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Q&A Error:', error);
      const msg =
        error instanceof Error
          ? error.message
          : 'An error occurred while getting the answer.';
      const errorMessage: Message = {
        sender: 'bot',
        content: <p className="text-destructive">{msg}</p>,
      };
      setMessages((prev) => [...prev, errorMessage]);
      toast({
        variant: 'destructive',
        title: 'Answer Failed',
        description: msg,
      });
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <Card className="h-[70vh] flex flex-col">
      <CardHeader>
        <CardTitle>Interactive Q&amp;A</CardTitle>
        <CardDescription>
          Ask specific questions about your document.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow overflow-hidden">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            {messages.length === 0 ? (
              <div className="text-center text-muted-foreground py-10">
                <Bot className="mx-auto h-12 w-12 mb-4" />
                <p>I&apos;m ready to answer your questions.</p>
                <p className="text-sm">
                  e.g., &quot;What is the penalty for early termination?&quot;
                </p>
              </div>
            ) : (
              messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex items-start gap-3 ${
                    msg.sender === 'user' ? 'justify-end' : ''
                  }`}
                >
                  {msg.sender === 'bot' && (
                    <div className="p-2 bg-primary rounded-full text-primary-foreground">
                      <Bot className="h-5 w-5 flex-shrink-0" />
                    </div>
                  )}
                  <div
                    className={`p-3 rounded-lg max-w-[80%] ${
                      msg.sender === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.sender === 'user' && (
                    <div className="p-2 bg-muted rounded-full text-foreground">
                      <User className="h-5 w-5 flex-shrink-0" />
                    </div>
                  )}
                </div>
              ))
            )}
            {isAnswering && (
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary rounded-full text-primary-foreground">
                  <Bot className="h-5 w-5 flex-shrink-0" />
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter className="border-t pt-6">
        <div className="flex w-full items-center space-x-2">
          <Input
            type="text"
            placeholder="e.g., 'What happens if I pay rent late?'"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAskQuestion()}
            disabled={isAnswering}
            className="bg-transparent"
          />
          <Button
            onClick={() => void handleAskQuestion()}
            disabled={isAnswering || !question.trim()}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Ask</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

const BotAnswer = ({ result }: { result: AnswerContractQuestionOutput }) => {
  const pct = Math.max(
    0,
    Math.min(100, Math.round((result.confidence <= 1 ? result.confidence * 100 : result.confidence)))
  );
  return (
    <div className="space-y-4 text-sm">
      <p className="whitespace-pre-wrap">{result.answer}</p>
      <div>
        <div className="flex justify-between items-center mb-1">
          <h4 className="text-xs font-semibold uppercase text-muted-foreground">
            Confidence
          </h4>
          <span className="text-sm font-medium">{pct}%</span>
        </div>
        <Progress value={pct} className="h-2" />
      </div>
      {result.sources && result.sources.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4" /> Sources
          </h4>
          <div className="space-y-2">
            {result.sources.map((source, i) => (
              <p
                key={i}
                className="text-xs p-2 bg-background/50 border rounded-md text-muted-foreground italic"
              >
                &quot;{source}&quot;
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
