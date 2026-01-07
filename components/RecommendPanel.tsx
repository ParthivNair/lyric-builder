'use client';

import { useState } from 'react';
import type { RecommendedSong } from '@/lib/types';

interface RecommendPanelProps {
  recommendations: RecommendedSong[];
  isLoading?: boolean;
  onApply: (songIds: string[]) => Promise<void>;
  onSkip: () => void;
}

export function RecommendPanel({
  recommendations,
  isLoading = false,
  onApply,
  onSkip,
}: RecommendPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isApplying, setIsApplying] = useState(false);

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleApply = async () => {
    if (selectedIds.size === 0) return;
    setIsApplying(true);
    await onApply(Array.from(selectedIds));
    setSelectedIds(new Set());
    setIsApplying(false);
  };

  if (isLoading) {
    return (
      <div className="bg-muted/50 border border-border rounded-lg p-4 mt-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Finding matching songs...
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="bg-muted/50 border border-border rounded-lg p-4 mt-3">
      <p className="text-sm text-muted-foreground mb-3">
        This thought might fit:
      </p>
      
      <div className="space-y-2 mb-4">
        {recommendations.map((song) => (
          <label
            key={song.id}
            className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
              selectedIds.has(song.id)
                ? 'bg-accent-muted/30 border border-accent/30'
                : 'bg-card border border-border hover:border-muted-foreground/50'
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
              {song.reason && (
                <p className="text-xs text-muted-foreground mt-0.5">{song.reason}</p>
              )}
            </div>
          </label>
        ))}
      </div>
      
      <div className="flex gap-2">
        <button
          onClick={handleApply}
          disabled={selectedIds.size === 0 || isApplying}
          className="px-3 py-1.5 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isApplying ? 'Applying...' : `Apply to ${selectedIds.size || 'selected'}`}
        </button>
        <button
          onClick={onSkip}
          className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}

