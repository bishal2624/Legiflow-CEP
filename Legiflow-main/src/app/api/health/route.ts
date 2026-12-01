import { NextResponse } from 'next/server';
import { getConfiguredGeminiApiKey, hasGeminiApiKey } from '@/lib/ai-utils';
import { DEFAULT_GEMINI_MODEL } from '@/ai/genkit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const aiConfigured = hasGeminiApiKey();
  const geminiKey = getConfiguredGeminiApiKey() || '';
  const rawFirebaseKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '';
  const firebaseHasValue = Boolean(
    rawFirebaseKey && !/your_|placeholder|example|replace_/i.test(rawFirebaseKey)
  );
  const firebaseKeyLooksValid =
    firebaseHasValue && rawFirebaseKey.startsWith('AIza');
  const keysConflict = Boolean(
    firebaseHasValue && geminiKey && rawFirebaseKey === geminiKey
  );

  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '';
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '';
  const appIdSender = appId.split(':')[1] || '';
  const firebaseAppMismatch = Boolean(
    messagingSenderId && appIdSender && messagingSenderId !== appIdSender
  );

  return NextResponse.json({
    status: 'ok',
    services: {
      aiConfigured,
      aiModel: DEFAULT_GEMINI_MODEL,
      firebaseConfigured: firebaseHasValue,
      firebaseKeyLooksValid,
      keysConflict,
      firebaseAppMismatch,
      ocrSupported: aiConfigured,
      documentFormats: [
        'pdf',
        'docx',
        'txt',
        'md',
        'png',
        'jpg',
        'jpeg',
        'webp',
      ],
    },
  });
}
