'use client';

import Link from 'next/link';
import type { SongWithThoughtCount } from '@/lib/types';

interface SongCardProps {
  song: SongWithThoughtCount;
}

const statusColors: Record<string, string> = {
  draft: 'bg-zinc-600 text-zinc-200',
  in_progress: 'bg-amber-900/50 text-amber-400',
  finished: 'bg-emerald-900/50 text-emerald-400',
};

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  in_progress: 'In Progress',
  finished: 'Finished',
};

function formatRelativeTime(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function SongCard({ song }: SongCardProps) {
  const truncatedNote = song.note 
    ? song.note.length > 120 
      ? song.note.slice(0, 120) + '...' 
      : song.note
    : null;

  return (
    <Link href={`/songs/${song.id}`}>
      <article className="group bg-card hover:bg-card-hover border border-border rounded-lg p-4 transition-all duration-200 cursor-pointer">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="font-semibold text-foreground group-hover:text-accent transition-colors line-clamp-1">
            {song.title}
          </h3>
          <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${statusColors[song.status]}`}>
            {statusLabels[song.status]}
          </span>
        </div>
        
        {truncatedNote && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {truncatedNote}
          </p>
        )}
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {song.thought_count || 0} thoughts
            </span>
          </div>
          <span>{formatRelativeTime(song.updated_at)}</span>
        </div>
      </article>
    </Link>
  );
}

