'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  getFirebaseAuth,
  getFirebaseConfigWarnings,
} from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  LoaderCircle,
  Mail,
  KeyRound,
  User,
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function formatAuthError(error: any): string {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication console.';
    case 'auth/api-keys-are-not-supported-by-this-api':
      return 'Firebase Auth rejected NEXT_PUBLIC_FIREBASE_API_KEY (Identity Toolkit API does not accept this key). Ensure NEXT_PUBLIC_FIREBASE_API_KEY in .env.local is your Firebase Web API key from Firebase Console (AIza...), not your Gemini API key.';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'The configured NEXT_PUBLIC_FIREBASE_API_KEY is invalid. Check your Firebase project settings.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, loading, isConfigured, refreshUser } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [configWarnings, setConfigWarnings] = useState<string[]>([]);

  useEffect(() => {
    setConfigWarnings(getFirebaseConfigWarnings());
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  const handleEmailSignIn = async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      toast({
        variant: 'destructive',
        title: 'Firebase Not Configured',
        description:
          'Set NEXT_PUBLIC_FIREBASE_API_KEY in your environment variables to enable sign-in.',
      });
      return;
    }
    if (!email.trim() || !password.trim()) {
      toast({
        variant: 'destructive',
        title: 'Missing Credentials',
        description: 'Please enter both your email and password.',
      });
      return;
    }

    setIsProcessing(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace('/dashboard');
    } catch (error: any) {
      console.error('Email Sign-In Error:', error?.code || error?.message);
      toast({
        variant: 'destructive',
        title: 'Sign-In Failed',
        description: formatAuthError(error),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEmailSignUp = async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      toast({
        variant: 'destructive',
        title: 'Firebase Not Configured',
        description:
          'Set NEXT_PUBLIC_FIREBASE_API_KEY in your environment variables to enable sign-up.',
      });
      return;
    }
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please enter your name, email, and password.',
      });
      return;
    }

    setIsProcessing(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await updateProfile(userCredential.user, {
        displayName: name.trim(),
      });
      refreshUser();
      router.replace('/dashboard');
    } catch (error: any) {
      console.error('Email Sign-Up Error:', error?.code || error?.message);
      toast({
        variant: 'destructive',
        title: 'Sign-Up Failed',
        description: formatAuthError(error),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading || (!loading && user)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoaderCircle className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md bg-card border">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Welcome to LegiFlow</CardTitle>
          <CardDescription>
            Please sign in or create an account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isConfigured && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Firebase Configuration Missing</AlertTitle>
              <AlertDescription className="text-xs">
                <code>NEXT_PUBLIC_FIREBASE_API_KEY</code> is not configured in
                your environment. Add your Firebase Web App credentials in{' '}
                <code>.env.local</code> (or Vercel project settings) and restart
                the server.
              </AlertDescription>
            </Alert>
          )}

          {isConfigured && configWarnings.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Firebase Configuration Warning</AlertTitle>
              <AlertDescription className="text-xs space-y-1">
                {configWarnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="space-y-4 pt-4">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleEmailSignIn()}
                  className="pl-10"
                  disabled={isProcessing || !isConfigured}
                />
              </div>

              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleEmailSignIn()}
                  className="pl-10 pr-10"
                  disabled={isProcessing || !isConfigured}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              <Button
                onClick={() => void handleEmailSignIn()}
                disabled={isProcessing || !isConfigured}
                className="w-full"
              >
                {isProcessing ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  'Sign In'
                )}
              </Button>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4 pt-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10"
                  disabled={isProcessing || !isConfigured}
                />
              </div>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  disabled={isProcessing || !isConfigured}
                />
              </div>

              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleEmailSignUp()}
                  className="pl-10 pr-10"
                  disabled={isProcessing || !isConfigured}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>

              <Button
                onClick={() => void handleEmailSignUp()}
                disabled={isProcessing || !isConfigured}
                className="w-full"
              >
                {isProcessing ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  'Sign Up'
                )}
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
