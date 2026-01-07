'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThoughtFilters, ThoughtCard, SongSelector, RecommendPanel, CreateSongFromLyricModal } from '@/components';
import { archiveThought, updateThought, linkThoughtToSongs } from '@/lib/actions';
import type { ThoughtWithSongs, RecommendedSong } from '@/lib/types';

interface ThoughtsClientProps {
  initialThoughts: ThoughtWithSongs[];
}

export function ThoughtsClient({ initialThoughts }: ThoughtsClientProps) {
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/6a854942-c582-4c42-bbfa-838b6f08686f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ThoughtsClient.tsx:init',message:'Initial thoughts data',data:{count:initialThoughts.length,categories:initialThoughts.map(t=>({id:t.id,category:t.category,text:t.text?.slice(0,30)}))},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,B'})}).catch(()=>{});
  // #endregion

  const router = useRouter();
  const [selectedThoughtForAttach, setSelectedThoughtForAttach] = useState<string | null>(null);
  const [selectedThoughtForSong, setSelectedThoughtForSong] = useState<ThoughtWithSongs | null>(null);
  const [suggestingForThought, setSuggestingForThought] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendedSong[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);

  const handleArchive = async (thoughtId: string) => {
    await archiveThought(thoughtId);
    router.refresh();
  };

  const handleEdit = async (thoughtId: string, text: string) => {
    await updateThought(thoughtId, { text });
    router.refresh();
  };

  const handleSuggestSongs = async (thoughtId: string, thoughtText: string) => {
    setSuggestingForThought(thoughtId);
    setIsLoadingRecs(true);
    setRecommendations([]);

    try {
      const response = await fetch('/api/recommend-songs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thoughtText }),
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.songs || []);
      }
    } catch (error) {
      console.error('Failed to get recommendations:', error);
    } finally {
      setIsLoadingRecs(false);
    }
  };

  const handleApplyRecommendations = async (songIds: string[]) => {
    if (!suggestingForThought || songIds.length === 0) return;

    await linkThoughtToSongs(suggestingForThought, songIds, 'candidate');
    setSuggestingForThought(null);
    setRecommendations([]);
    router.refresh();
  };

  const handleSkipRecommendations = () => {
    setSuggestingForThought(null);
    setRecommendations([]);
  };

  const selectedThought = initialThoughts.find((t) => t.id === selectedThoughtForAttach);
  const existingLinks = useMemo(() => {
    return selectedThought?.linked_songs?.map((s) => s.id) || [];
  }, [selectedThought]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span className="text-sm">Back</span>
              </Link>
              <div className="h-6 w-px bg-border" />
              <h1 className="text-lg font-semibold text-foreground">Thought Backlog</h1>
            </div>
            
            <span className="text-sm text-muted-foreground">
              {initialThoughts.length} thought{initialThoughts.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="mb-6">
          <ThoughtFilters />
        </div>

        {/* Thoughts list */}
        {initialThoughts.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No thoughts found</h3>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters or capture new thoughts from the home page.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {initialThoughts.map((thought) => (
              <div key={thought.id}>
                <ThoughtCard
                  thought={thought}
                  showLinkedSongs
                  onEdit={(text) => handleEdit(thought.id, text)}
                  onArchive={() => handleArchive(thought.id)}
                  onAttach={() => setSelectedThoughtForAttach(thought.id)}
                  onSuggestSongs={() => handleSuggestSongs(thought.id, thought.text)}
                  onCreateSong={() => setSelectedThoughtForSong(thought)}
                  onAnalyzed={() => router.refresh()}
                />
                
                {/* Inline recommendation panel */}
                {suggestingForThought === thought.id && (
                  <div className="ml-4 mt-2">
                    <RecommendPanel
                      recommendations={recommendations}
                      isLoading={isLoadingRecs}
                      onApply={handleApplyRecommendations}
                      onSkip={handleSkipRecommendations}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Song selector modal */}
      <SongSelector
        thoughtId={selectedThoughtForAttach || ''}
        isOpen={!!selectedThoughtForAttach}
        onClose={() => {
          setSelectedThoughtForAttach(null);
          router.refresh();
        }}
        existingLinks={existingLinks}
      />

      {/* Create song from lyric modal */}
      <CreateSongFromLyricModal
        isOpen={!!selectedThoughtForSong}
        onClose={() => setSelectedThoughtForSong(null)}
        thoughtId={selectedThoughtForSong?.id || ''}
        lyricText={selectedThoughtForSong?.text || ''}
      />
    </div>
  );
}

