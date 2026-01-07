'use client';

import { useState } from 'react';
import { ThoughtCard } from './ThoughtCard';
import { updateThought, updateLinkRelation, removeLinkFromSong } from '@/lib/actions';
import type { Thought, SongThoughtLink } from '@/lib/types';

interface SongThoughtListProps {
  thoughts: (Thought & { link: SongThoughtLink })[];
  songId: string;
}

export function SongThoughtList({ thoughts, songId }: SongThoughtListProps) {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  if (thoughts.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p className="text-sm">No thoughts attached yet.</p>
        <p className="text-xs mt-1">Add thoughts from the right panel or capture new ones above.</p>
      </div>
    );
  }

  const handleEdit = async (thoughtId: string, text: string) => {
    setIsLoading(thoughtId);
    try {
      await updateThought(thoughtId, { text });
    } finally {
      setIsLoading(null);
    }
  };

  const handleMarkUsed = async (linkId: string) => {
    setIsLoading(linkId);
    try {
      await updateLinkRelation(linkId, 'used');
    } finally {
      setIsLoading(null);
    }
  };

  const handleMarkRejected = async (linkId: string) => {
    setIsLoading(linkId);
    try {
      await updateLinkRelation(linkId, 'rejected');
    } finally {
      setIsLoading(null);
    }
  };

  const handleKeepGeneral = async (thoughtId: string) => {
    setIsLoading(thoughtId);
    try {
      await removeLinkFromSong(thoughtId, songId);
    } finally {
      setIsLoading(null);
    }
  };

  // Separate into candidates and used
  const candidates = thoughts.filter((t) => t.link.relation_type === 'candidate');
  const used = thoughts.filter((t) => t.link.relation_type === 'used');

  return (
    <div className="space-y-6">
      {used.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Used in verse ({used.length})
          </h4>
          <div className="space-y-3">
            {used.map((thought) => (
              <ThoughtCard
                key={thought.id}
                thought={thought}
                link={thought.link}
                variant="song-detail"
                onEdit={(text) => handleEdit(thought.id, text)}
                onMarkRejected={() => handleMarkRejected(thought.link.id)}
                onKeepGeneral={() => handleKeepGeneral(thought.id)}
              />
            ))}
          </div>
        </div>
      )}

      {candidates.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-amber-400 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Candidates ({candidates.length})
          </h4>
          <div className="space-y-3">
            {candidates.map((thought) => (
              <ThoughtCard
                key={thought.id}
                thought={thought}
                link={thought.link}
                variant="song-detail"
                onEdit={(text) => handleEdit(thought.id, text)}
                onMarkUsed={isLoading === thought.link.id ? undefined : () => handleMarkUsed(thought.link.id)}
                onMarkRejected={() => handleMarkRejected(thought.link.id)}
                onKeepGeneral={() => handleKeepGeneral(thought.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

