import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { getFirebaseDb } from '@/lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { addNotification, writeLocalHistoryItem } from '@/lib/user-storage';

interface SaveHistoryParams {
  type: 'comparison' | 'analysis';
  title?: string;
  textA?: string;
  textB?: string;
  documentText?: string;
  clauses?: string[];
}

function withWriteTimeout<T>(promise: Promise<T>, ms = 6000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Firestore save timed out')), ms)
    ),
  ]);
}

export function useHistorySave() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const saveToHistory = async (data: SaveHistoryParams) => {
    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'You must be logged in to save history.',
        variant: 'destructive',
      });
      return false;
    }

    setIsSaving(true);
    const db = getFirebaseDb();
    const fallbackId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    let historyId = fallbackId;
    const baseData = {
      ...data,
      userId: user.uid,
      timestamp: new Date().toISOString(),
    };

    try {
      if (db) {
        const historyRef = doc(collection(db, 'history'));
        historyId = historyRef.id;
        await withWriteTimeout(
          setDoc(historyRef, {
            ...baseData,
            timestamp: serverTimestamp(),
          })
        );
      } else {
        throw new Error('Firestore is not initialized.');
      }

      // Keep local mirror for offline / quick agreements listing
      writeLocalHistoryItem({ ...baseData, id: historyId });

      addNotification({
        title:
          data.type === 'analysis'
            ? 'Document Analysis Saved'
            : 'Comparison Saved',
        message: `Saved ${data.title || data.type} to your history.`,
        severity: 'safe',
      });

      toast({
        title: 'Saved to History',
        description: `Your ${data.type} has been successfully saved to the cloud.`,
      });
      return true;
    } catch (error) {
      console.error('Error saving history to Firestore:', error);

      try {
        writeLocalHistoryItem({ ...baseData, id: historyId });
        addNotification({
          title:
            data.type === 'analysis'
              ? 'Document Analysis Saved Locally'
              : 'Comparison Saved Locally',
          message: `Saved ${data.title || data.type} to browser storage.`,
          severity: 'info',
        });

        toast({
          title: 'Saved Locally',
          description:
            'Cloud save was unavailable or timed out. Saved to your browser storage instead.',
        });
        return true;
      } catch (localError) {
        console.error('Failed to save to local storage', localError);
        toast({
          title: 'Save Failed',
          description:
            'Could not save to cloud or local storage. Your browser might be restricting storage.',
          variant: 'destructive',
        });
        return false;
      }
    } finally {
      setIsSaving(false);
    }
  };

  return { saveToHistory, isSaving };
}
