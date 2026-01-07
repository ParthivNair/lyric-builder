'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SongCard, NewSongModal, ThoughtCapture, ThoughtCard, SongSelector, CreateSongFromLyricModal } from '@/components';
import type { SongWithThoughtCount, Thought } from '@/lib/types';

interface HomeClientProps {
  initialSongs: SongWithThoughtCount[];
  initialThoughts: Thought[];
}

export function HomeClient({ initialSongs, initialThoughts }: HomeClientProps) {
  const router = useRouter();
  const [isNewSongModalOpen, setIsNewSongModalOpen] = useState(false);
  const [selectedThoughtForAttach, setSelectedThoughtForAttach] = useState<string | null>(null);
  const [selectedThoughtForSong, setSelectedThoughtForSong] = useState<Thought | null>(null);

  const handleRefresh = () => {
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-foreground">Rap Builder</h1>
            </div>
            
            <nav className="flex items-center gap-4">
              <Link
                href="/thoughts"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Thoughts
              </Link>
              <button
                onClick={() => setIsNewSongModalOpen(true)}
                className="px-4 py-2 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Song
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column: Songs */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Songs</h2>
              <span className="text-sm text-muted-foreground">{initialSongs.length} total</span>
            </div>

            {initialSongs.length === 0 ? (
              <div className="bg-card border border-border rounded-lg p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">No songs yet</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Start by creating your first song. Brain dump the concept and start collecting thoughts.
                </p>
                <button
                  onClick={() => setIsNewSongModalOpen(true)}
                  className="px-4 py-2 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors"
                >
                  Create your first song
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {initialSongs.map((song) => (
                  <SongCard key={song.id} song={song} />
                ))}
              </div>
            )}
          </div>

          {/* Right column: Thought capture and inbox */}
          <div className="lg:col-span-1 space-y-6">
            {/* Quick thought capture */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-3">Quick Thought</h2>
              <ThoughtCapture
                placeholder="Drop a bar, word, or feeling..."
                onSuccess={handleRefresh}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Captured thoughts stay safe. Attach to songs when you&apos;re ready.
              </p>
            </div>

            {/* Thought inbox */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-foreground">Thought Inbox</h2>
                <Link
                  href="/thoughts"
                  className="text-sm text-accent hover:text-accent-hover transition-colors"
                >
                  View all
                </Link>
              </div>

              {initialThoughts.length === 0 ? (
                <div className="bg-card border border-border rounded-lg p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No thoughts captured yet. Drop your first idea above.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {initialThoughts.map((thought) => (
                    <ThoughtCard
                      key={thought.id}
                      thought={thought}
                      variant="compact"
                      onAttach={() => setSelectedThoughtForAttach(thought.id)}
                      onCreateSong={() => setSelectedThoughtForSong(thought)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      <NewSongModal
        isOpen={isNewSongModalOpen}
        onClose={() => {
          setIsNewSongModalOpen(false);
          handleRefresh();
        }}
      />
      
      <SongSelector
        thoughtId={selectedThoughtForAttach || ''}
        isOpen={!!selectedThoughtForAttach}
        onClose={() => {
          setSelectedThoughtForAttach(null);
          handleRefresh();
        }}
      />

      {selectedThoughtForSong && (
        <CreateSongFromLyricModal
          isOpen={!!selectedThoughtForSong}
          onClose={() => {
            setSelectedThoughtForSong(null);
            handleRefresh();
          }}
          lyricText={selectedThoughtForSong.text}
          thoughtId={selectedThoughtForSong.id}
        />
      )}
    </div>
  );
}

