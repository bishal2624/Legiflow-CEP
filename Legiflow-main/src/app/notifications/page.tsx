'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { CheckCheck, Trash2 } from 'lucide-react';
import {
  NotificationItem,
  readNotifications,
  writeNotifications,
} from '@/lib/user-storage';

const SEVERITY_STYLES: Record<NotificationItem['severity'], string> = {
  high: 'border-destructive/50 bg-destructive/15 text-foreground',
  medium: 'border-yellow-500/50 bg-yellow-500/15 text-foreground',
  safe: 'border-green-500/50 bg-green-500/15 text-foreground',
  info: 'border-primary/40 bg-primary/10 text-foreground',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    setNotifications(readNotifications());
  }, []);

  const markRead = (id: string) => {
    const next = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    setNotifications(next);
    writeNotifications(next);
  };

  const markAllRead = () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    writeNotifications(next);
  };

  const dismissOne = (id: string) => {
    const next = notifications.filter((n) => n.id !== id);
    setNotifications(next);
    writeNotifications(next);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <main>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>🔔 Notifications</CardTitle>
              <CardDescription>
                Recent risk alerts, analysis saves, and legal advisories.
              </CardDescription>
            </div>
            {notifications.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={markAllRead}
                disabled={unreadCount === 0}
              >
                <CheckCheck className="h-4 w-4 mr-2" />
                Mark all read ({unreadCount})
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                You have no notifications right now.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((item) => (
                  <Card
                    key={item.id}
                    className={`p-4 flex items-start justify-between gap-4 ${
                      SEVERITY_STYLES[item.severity]
                    } ${item.read ? 'opacity-70' : ''}`}
                    onClick={() => !item.read && markRead(item.id)}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">
                          {item.title}
                        </span>
                        {!item.read && (
                          <Badge variant="default" className="text-[10px]">
                            New
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Dismiss notification"
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissOne(item.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
