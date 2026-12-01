'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/hooks/use-theme';
import { Switch } from '@/components/ui/switch';
import { updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, CheckCircle2, AlertTriangle } from 'lucide-react';

interface HealthStatus {
  services: {
    aiConfigured: boolean;
    aiModel?: string;
    firebaseConfigured: boolean;
    firebaseKeyLooksValid?: boolean;
    keysConflict?: boolean;
    firebaseAppMismatch?: boolean;
    ocrSupported: boolean;
  };
}

function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="flex items-center space-x-2">
      <Switch
        id="theme-mode"
        checked={theme === 'dark'}
        onCheckedChange={toggleTheme}
      />
      <Label htmlFor="theme-mode">
        {theme === 'dark' ? 'Dark' : 'Light'} Mode
      </Label>
    </div>
  );
}

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
  }, [user?.displayName]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  const handleSaveName = async () => {
    if (!user || !displayName.trim()) return;
    setIsSavingProfile(true);
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      refreshUser();
      toast({
        title: 'Profile Updated',
        description: 'Your display name has been updated.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description:
          error instanceof Error
            ? error.message
            : 'Could not update profile name.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <main>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Settings</CardTitle>
          <CardDescription>
            Manage your profile, theme, and check platform service status.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Profile Name</Label>
            <div className="flex gap-2">
              <Input
                id="name"
                value={displayName}
                placeholder="Enter your name"
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!user || isSavingProfile}
              />
              <Button
                onClick={() => void handleSaveName()}
                disabled={
                  !user ||
                  isSavingProfile ||
                  !displayName.trim() ||
                  displayName.trim() === (user.displayName || '')
                }
              >
                {isSavingProfile ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  'Save'
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" readOnly value={user?.email || 'No email set'} />
          </div>

          <div>
            <Label>Theme</Label>
            <div className="pt-2">
              <ThemeSwitcher />
            </div>
          </div>

          {health && (
            <div className="pt-4 border-t space-y-3">
              <Label>Service Status</Label>
              <div className="grid gap-2 text-sm">
                <div className="flex items-center justify-between p-2.5 rounded-md border">
                  <span>Gemini AI &amp; Sample Generation</span>
                  {health.services.aiConfigured ? (
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Missing GEMINI_API_KEY
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-md border">
                  <span>Scanned PDF / Image OCR</span>
                  {health.services.ocrSupported ? (
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                      Enabled (Gemini OCR)
                    </Badge>
                  ) : (
                    <Badge variant="outline">Requires GEMINI_API_KEY</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-md border">
                  <span>Firebase Auth &amp; Firestore</span>
                  {health.services.keysConflict ? (
                    <Badge variant="destructive">
                      Key Conflict (Matches GEMINI_API_KEY)
                    </Badge>
                  ) : health.services.firebaseConfigured &&
                    health.services.firebaseKeyLooksValid !== false ? (
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                      Configured
                    </Badge>
                  ) : health.services.firebaseConfigured ? (
                    <Badge variant="destructive">
                      Invalid Web Key Format
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      Missing NEXT_PUBLIC_FIREBASE_API_KEY
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
