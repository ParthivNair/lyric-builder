'use client';

import { useState } from 'react';
import { createThought, linkThoughtToSongs } from '@/lib/actions';
import { RecommendPanel } from './RecommendPanel';
import type { RecommendedSong } from '@/lib/types';

interface ThoughtCaptureProps {
  songId?: string; // If provided, scopes thought to this song
  placeholder?: string;
  onSuccess?: () => void;
}

export function ThoughtCapture({
  songId,
  placeholder = "Drop a bar, idea, or feeling...",
  onSuccess,
}: ThoughtCaptureProps) {
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendedSong[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [pendingThoughtId, setPendingThoughtId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = text.trim();
    if (!trimmedText) return;

    setIsSubmitting(true);
    setError(null);
    setRecommendations([]);

    try {
      // Create the thought
      const thought = await createThought({
        text: trimmedText,
        origin: songId ? 'song_scoped' : 'general',
        songId,
      });

      // If no songId, get recommendations for general thoughts
      if (!songId) {
        setPendingThoughtId(thought.id);
        setIsLoadingRecs(true);
        
        try {
          const response = await fetch('/api/recommend-songs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ thoughtText: trimmedText }),
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.songs && data.songs.length > 0) {
              setRecommendations(data.songs);
            } else {
              // No recommendations, just clear
              setText('');
              onSuccess?.();
            }
          } else {
            // API error, but thought was saved
            setText('');
            onSuccess?.();
          }
        } catch {
          // Network error, but thought was saved
          setText('');
          onSuccess?.();
        } finally {
          setIsLoadingRecs(false);
        }
      } else {
        // Scoped to song, just clear
        setText('');
        onSuccess?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save thought');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyRecommendations = async (songIds: string[]) => {
    if (!pendingThoughtId || songIds.length === 0) return;
    
    try {
      await linkThoughtToSongs(pendingThoughtId, songIds, 'candidate');
      setRecommendations([]);
      setPendingThoughtId(null);
      setText('');
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link thought');
    }
  };

  const handleSkipRecommendations = () => {
    setRecommendations([]);
    setPendingThoughtId(null);
    setText('');
    onSuccess?.();
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm rounded-lg p-3 mb-3">
            {error}
          </div>
        )}
        
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            rows={3}
            className="resize-y min-h-[80px] pr-24"
            disabled={isSubmitting || isLoadingRecs}
          />
          <button
            type="submit"
            disabled={!text.trim() || isSubmitting || isLoadingRecs}
            className="absolute bottom-3 right-3 px-3 py-1.5 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      {/* Recommendation panel for general thoughts */}
      {!songId && (
        <RecommendPanel
          recommendations={recommendations}
          isLoading={isLoadingRecs}
          onApply={handleApplyRecommendations}
          onSkip={handleSkipRecommendations}
        />
      )}
    </div>
  );
}

