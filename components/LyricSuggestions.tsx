'use client';

import { useState, useEffect } from 'react';

interface LyricSuggestion {
  text: string;
  type: 'continuation' | 'starting';
  confidence: number;
}

interface LyricSuggestionsProps {
  lyricText: string;
  onAccept?: (suggestion: string, type: 'continuation' | 'starting') => void;
  compact?: boolean;
}

export function LyricSuggestions({ lyricText, onAccept, compact = false }: LyricSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<{
    continuations: LyricSuggestion[];
    startingPoints: LyricSuggestion[];
  }>({ continuations: [], startingPoints: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const loadSuggestions = async () => {
    if (hasLoaded) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/suggest-lyrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lyricText }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
        setHasLoaded(true);
      }
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-load on mount
  useEffect(() => {
    loadSuggestions();
  }, [lyricText]);

  if (isLoading) {
    return (
      <div className="text-xs text-zinc-500 italic animate-pulse">
        Generating suggestions...
      </div>
    );
  }

  if (!hasLoaded || (suggestions.continuations.length === 0 && suggestions.startingPoints.length === 0)) {
    return null;
  }

  if (compact) {
    // Compact view - just show one suggestion inline
    const firstSuggestion = suggestions.continuations[0] || suggestions.startingPoints[0];
    if (!firstSuggestion) return null;

    return (
      <div 
        className="text-sm text-zinc-500 italic cursor-pointer hover:text-zinc-400 transition-colors"
        onClick={() => onAccept?.(firstSuggestion.text, firstSuggestion.type)}
        title="Click to accept suggestion"
      >
        {firstSuggestion.type === 'starting' ? (
          <>
            <span className="text-zinc-600">↑ </span>
            {firstSuggestion.text}
          </>
        ) : (
          <>
            {firstSuggestion.text}
            <span className="text-zinc-600"> ↓</span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 mt-3 pt-3 border-t border-zinc-800">
      {/* Continuations */}
      {suggestions.continuations.length > 0 && (
        <div>
          <p className="text-xs text-zinc-500 mb-1.5 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            Continue with...
          </p>
          <div className="space-y-1">
            {suggestions.continuations.map((s, i) => (
              <div
                key={`cont-${i}`}
                onClick={() => onAccept?.(s.text, 'continuation')}
                className="text-sm text-zinc-500 italic px-3 py-1.5 rounded bg-zinc-900/50 cursor-pointer hover:bg-zinc-800 hover:text-zinc-300 transition-colors group"
              >
                <span className="text-zinc-600 group-hover:text-zinc-500">→ </span>
                {s.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Starting points */}
      {suggestions.startingPoints.length > 0 && (
        <div>
          <p className="text-xs text-zinc-500 mb-1.5 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
            Start with...
          </p>
          <div className="space-y-1">
            {suggestions.startingPoints.map((s, i) => (
              <div
                key={`start-${i}`}
                onClick={() => onAccept?.(s.text, 'starting')}
                className="text-sm text-zinc-500 italic px-3 py-1.5 rounded bg-zinc-900/50 cursor-pointer hover:bg-zinc-800 hover:text-zinc-300 transition-colors group"
              >
                <span className="text-zinc-600 group-hover:text-zinc-500">← </span>
                {s.text}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[10px] text-zinc-600 italic">
        Click a suggestion to accept it
      </p>
    </div>
  );
}

