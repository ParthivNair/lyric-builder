'use client';

import { useState } from 'react';
import type { Thought, ThoughtWithSongs, SongThoughtLink } from '@/lib/types';
import { updateThoughtAnalysis } from '@/lib/actions';

interface ThoughtCardProps {
  thought: Thought | ThoughtWithSongs;
  variant?: 'default' | 'compact' | 'song-detail';
  link?: SongThoughtLink;
  showLinkedSongs?: boolean;
  onAttach?: () => void;
  onMarkUsed?: () => void;
  onMarkRejected?: () => void;
  onKeepGeneral?: () => void;
  onArchive?: () => void;
  onEdit?: (text: string) => void;
  onSuggestSongs?: () => void;
  onAnalyzed?: () => void;
  onCreateSong?: () => void;
}

const statusColors: Record<string, string> = {
  raw: 'bg-zinc-600 text-zinc-300',
  suggested: 'bg-blue-900/50 text-blue-400',
  attached: 'bg-purple-900/50 text-purple-400',
  archived: 'bg-zinc-800 text-zinc-500',
};

const categoryColors: Record<string, string> = {
  unanalyzed: 'bg-zinc-700 text-zinc-400',
  motive: 'bg-indigo-900/50 text-indigo-400 border border-indigo-700/50',
  lyrics: 'bg-pink-900/50 text-pink-400 border border-pink-700/50',
};

const categoryIcons: Record<string, string> = {
  motive: '💡',
  lyrics: '🎤',
};

const relationColors: Record<string, string> = {
  candidate: 'bg-amber-900/50 text-amber-400',
  used: 'bg-emerald-900/50 text-emerald-400',
  rejected: 'bg-red-900/50 text-red-400',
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

export function ThoughtCard({
  thought,
  variant = 'default',
  link,
  showLinkedSongs = false,
  onAttach,
  onMarkUsed,
  onMarkRejected,
  onKeepGeneral,
  onArchive,
  onEdit,
  onSuggestSongs,
  onAnalyzed,
  onCreateSong,
}: ThoughtCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(thought.text);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{
    category: 'motive' | 'lyrics';
    confidence: number;
    deviceDetails?: Record<string, string[]>;
  } | null>(null);

  const handleSave = async () => {
    if (!onEdit || editText === thought.text) {
      setIsEditing(false);
      return;
    }
    setIsLoading(true);
    await onEdit(editText);
    setIsLoading(false);
    setIsEditing(false);
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-thought', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: thought.text }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setAnalysisResult({
          category: data.category,
          confidence: data.confidence,
          deviceDetails: data.analysis?.deviceDetails,
        });
        
        // Save the analysis to the database
        await updateThoughtAnalysis(thought.id, data.category, data.poetry_devices);
        onAnalyzed?.();
      }
    } catch (error) {
      console.error('Failed to analyze:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const thoughtWithSongs = thought as ThoughtWithSongs;
  const linkedSongs = showLinkedSongs ? thoughtWithSongs.linked_songs : undefined;
  
  // Use the thought's category or the fresh analysis result
  const displayCategory = analysisResult?.category || thought.category;
  const isAnalyzed = displayCategory !== 'unanalyzed';

  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/6a854942-c582-4c42-bbfa-838b6f08686f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ThoughtCard.tsx:displayCategory',message:'Category check',data:{thoughtId:thought.id,thoughtCategory:thought.category,analysisResultCategory:analysisResult?.category,displayCategory,isAnalyzed,hasOnCreateSong:!!onCreateSong,shouldShowButton:!!onCreateSong && displayCategory === 'lyrics'},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,B,C,E'})}).catch(()=>{});
  // #endregion

  if (variant === 'compact') {
    return (
      <div className="bg-card border border-border rounded-lg p-3 hover:bg-card-hover transition-colors">
        <div className="flex items-center gap-2 mb-1">
          {isAnalyzed && (
            <span className={`text-xs px-1.5 py-0.5 rounded ${categoryColors[displayCategory]}`}>
              {categoryIcons[displayCategory]} {displayCategory}
            </span>
          )}
        </div>
        <p className="text-sm text-foreground line-clamp-2 mb-2">{thought.text}</p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{formatRelativeTime(thought.created_at)}</span>
          <div className="flex items-center gap-2">
            {!isAnalyzed && (
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                {isAnalyzing ? '...' : 'Analyze'}
              </button>
            )}
            {onCreateSong && displayCategory === 'lyrics' && (
              <button
                onClick={onCreateSong}
                className="text-pink-400 hover:text-pink-300 transition-colors font-medium"
              >
                Create Song
              </button>
            )}
            {onAttach && (
              <button
                onClick={onAttach}
                className="text-accent hover:text-accent-hover transition-colors"
              >
                Attach...
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="bg-card border border-border rounded-lg p-4 transition-all duration-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Category badge - prominent when analyzed */}
          {isAnalyzed && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${categoryColors[displayCategory]}`}>
              {categoryIcons[displayCategory]} {displayCategory}
              {analysisResult?.confidence && (
                <span className="ml-1 opacity-70">
                  {Math.round(analysisResult.confidence * 100)}%
                </span>
              )}
            </span>
          )}
          <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[thought.status]}`}>
            {thought.status}
          </span>
          {link && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${relationColors[link.relation_type]}`}>
              {link.relation_type}
            </span>
          )}
          {thought.origin === 'song_scoped' && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-violet-900/50 text-violet-400">
              scoped
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatRelativeTime(thought.created_at)}
        </span>
      </div>

      {/* Content */}
      {isEditing ? (
        <div className="mb-3">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full min-h-[80px] resize-y"
            autoFocus
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="text-xs px-3 py-1.5 bg-accent text-black rounded hover:bg-accent-hover transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={() => {
                setEditText(thought.text);
                setIsEditing(false);
              }}
              className="text-xs px-3 py-1.5 bg-muted text-muted-foreground rounded hover:bg-border transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-foreground mb-3 whitespace-pre-wrap">{thought.text}</p>
      )}

      {/* Poetry devices */}
      {thought.poetry_devices && thought.poetry_devices.length > 0 && (
        <div className="mb-3">
          <div className="flex flex-wrap gap-1">
            {thought.poetry_devices.map((device) => (
              <span
                key={device}
                className="text-xs px-2 py-0.5 rounded bg-cyan-900/30 text-cyan-400 border border-cyan-800/50"
                title={analysisResult?.deviceDetails?.[device]?.join(', ')}
              >
                {device}
              </span>
            ))}
          </div>
          {/* Show examples from analysis */}
          {analysisResult?.deviceDetails && Object.keys(analysisResult.deviceDetails).length > 0 && (
            <div className="mt-2 text-xs text-muted-foreground">
              {Object.entries(analysisResult.deviceDetails).slice(0, 2).map(([device, examples]) => (
                <div key={device} className="italic">
                  {device}: {examples.slice(0, 2).join(', ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Linked songs */}
      {linkedSongs && linkedSongs.length > 0 && (
        <div className="mb-3">
          <p className="text-xs text-muted-foreground mb-1">Linked to:</p>
          <div className="flex flex-wrap gap-1">
            {linkedSongs.map((s) => (
              <span
                key={s.id}
                className="text-xs px-2 py-0.5 rounded bg-muted text-foreground"
              >
                {s.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
        {/* Create Song button - only for lyrics */}
        {onCreateSong && displayCategory === 'lyrics' && (
          <button
            onClick={onCreateSong}
            className="text-xs text-pink-400 hover:text-pink-300 transition-colors flex items-center gap-1 font-medium"
            ref={(el) => {
              // #region agent log
              if (el) fetch('http://127.0.0.1:7242/ingest/6a854942-c582-4c42-bbfa-838b6f08686f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ThoughtCard.tsx:CreateSongButton',message:'Button rendered in DOM',data:{thoughtId:thought.id,buttonExists:true},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'F'})}).catch(()=>{});
              // #endregion
            }}
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
            Create Song
          </button>
        )}
        {/* Analyze button - only show if not analyzed */}
        {!isAnalyzed && (
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
          >
            {isAnalyzing ? (
              <>
                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Analyze
              </>
            )}
          </button>
        )}
        {/* Re-analyze button if already analyzed */}
        {isAnalyzed && (
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="text-xs text-muted-foreground hover:text-cyan-400 transition-colors"
          >
            {isAnalyzing ? '...' : 'Re-analyze'}
          </button>
        )}
        {onEdit && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Edit
          </button>
        )}
        {onAttach && (
          <button
            onClick={onAttach}
            className="text-xs text-accent hover:text-accent-hover transition-colors"
          >
            Attach to song
          </button>
        )}
        {onSuggestSongs && (
          <button
            onClick={onSuggestSongs}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Suggest songs...
          </button>
        )}
        {onMarkUsed && (
          <button
            onClick={onMarkUsed}
            className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            Mark used
          </button>
        )}
        {onMarkRejected && (
          <button
            onClick={onMarkRejected}
            className="text-xs text-red-400 hover:text-red-300 transition-colors"
          >
            Reject
          </button>
        )}
        {onKeepGeneral && (
          <button
            onClick={onKeepGeneral}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Keep general
          </button>
        )}
        {onArchive && (
          <button
            onClick={onArchive}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Archive
          </button>
        )}
      </div>
    </article>
  );
}
