'use client';

import { useState, useEffect, useRef } from 'react';
import { getSongs, linkThoughtToSongs } from '@/lib/actions';
import type { SongWithThoughtCount } from '@/lib/types';

interface SongSelectorProps {
  thoughtId: string;
  isOpen: boolean;
  onClose: () => void;
  existingLinks?: string[]; // IDs of songs already linked
}

export function SongSelector({
  thoughtId,
  isOpen,
  onClose,
  existingLinks = [],
}: SongSelectorProps) {
  const [songs, setSongs] = useState<SongWithThoughtCount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Use ref to track existingLinks without triggering re-renders
  const existingLinksRef = useRef(existingLinks);
  existingLinksRef.current = existingLinks;

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      getSongs()
        .then((data) => {
          // Filter out already linked songs using ref to get latest value
          const available = data.filter((s) => !existingLinksRef.current.includes(s.id));
          setSongs(available);
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Failed to load songs');
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setSelectedIds(new Set());
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleSubmit = async () => {
    if (selectedIds.size === 0) return;
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      await linkThoughtToSongs(thoughtId, Array.from(selectedIds), 'candidate');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link songs');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-card border border-border rounded-xl w-full max-w-md shadow-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Attach to Songs</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm rounded-lg p-3 mb-3">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <svg className="w-6 h-6 animate-spin text-muted-foreground" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : songs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 text-sm">
              No songs available to link.
            </p>
          ) : (
            <div className="space-y-2">
              {songs.map((song) => (
                <label
                  key={song.id}
                  className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedIds.has(song.id)
                      ? 'bg-accent-muted/30 border border-accent/30'
                      : 'bg-muted border border-border hover:border-muted-foreground/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(song.id)}
                    onChange={() => toggleSelection(song.id)}
                    className="mt-0.5 w-4 h-4 rounded border-border text-accent focus:ring-accent"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{song.title}</p>
                    {song.note && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {song.note}
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 p-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={selectedIds.size === 0 || isSubmitting}
            className="px-4 py-2 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Linking...' : `Link to ${selectedIds.size} song${selectedIds.size !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

