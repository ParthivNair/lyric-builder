'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { updateSong, deleteSong, linkThoughtToSongs } from '@/lib/actions';
import { ThoughtCapture, SongThoughtList, ThoughtCard } from '@/components';
import type { Song, Thought, SongThoughtLink } from '@/lib/types';

interface SongDetailClientProps {
  song: Song;
  attachedThoughts: (Thought & { link: SongThoughtLink })[];
  suggestedThoughts: Thought[];
}

const statusOptions = [
  { value: 'draft', label: 'Draft', color: 'bg-zinc-600' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-amber-600' },
  { value: 'finished', label: 'Finished', color: 'bg-emerald-600' },
];

export function SongDetailClient({
  song,
  attachedThoughts,
  suggestedThoughts,
}: SongDetailClientProps) {
  const router = useRouter();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [title, setTitle] = useState(song.title);
  const [note, setNote] = useState(song.note || '');
  const [mood, setMood] = useState(song.mood || '');
  const [tempo, setTempo] = useState(song.tempo || '');
  const [tags, setTags] = useState(song.tags?.join(', ') || '');
  const [verseDraft, setVerseDraft] = useState(song.verse_draft || '');
  const [status, setStatus] = useState(song.status);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSaveField = async (field: string, value: string | string[]) => {
    setIsSaving(true);
    try {
      await updateSong(song.id, { [field]: value });
      router.refresh();
    } catch (error) {
      console.error('Failed to save:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setStatus(newStatus as Song['status']);
    await handleSaveField('status', newStatus);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteSong(song.id);
      router.push('/');
    } catch (error) {
      console.error('Failed to delete:', error);
      setIsDeleting(false);
    }
  };

  const handleAttachSuggested = async (thoughtId: string) => {
    try {
      await linkThoughtToSongs(thoughtId, [song.id], 'candidate');
      router.refresh();
    } catch (error) {
      console.error('Failed to attach:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-accent flex items-center justify-center">
                  <svg className="w-4 h-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-foreground">Rap Builder</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {isSaving && (
                <span className="text-xs text-muted-foreground">Saving...</span>
              )}
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="text-sm text-muted-foreground hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left column: Song details */}
          <div className="lg:col-span-3 space-y-6">
            {/* Title & Status */}
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                {isEditingTitle ? (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => {
                      setIsEditingTitle(false);
                      if (title !== song.title) {
                        handleSaveField('title', title);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setIsEditingTitle(false);
                        if (title !== song.title) {
                          handleSaveField('title', title);
                        }
                      }
                    }}
                    className="text-2xl font-bold bg-transparent border-none p-0 focus:ring-0"
                    autoFocus
                  />
                ) : (
                  <h1
                    className="text-2xl font-bold text-foreground cursor-pointer hover:text-accent transition-colors"
                    onClick={() => setIsEditingTitle(true)}
                  >
                    {song.title}
                  </h1>
                )}
                
                <select
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="text-sm h-8 w-auto"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Note */}
              <div className="mb-4">
                <label className="block text-xs text-muted-foreground mb-1.5">
                  Concept / Brain Dump
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onBlur={() => {
                    if (note !== (song.note || '')) {
                      handleSaveField('note', note);
                    }
                  }}
                  placeholder="What's this song about? Who's it for? What's the story?"
                  rows={4}
                  className="resize-y"
                />
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">
                    Mood
                  </label>
                  <input
                    type="text"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    onBlur={() => {
                      if (mood !== (song.mood || '')) {
                        handleSaveField('mood', mood);
                      }
                    }}
                    placeholder="angry, nostalgic..."
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">
                    Tempo
                  </label>
                  <input
                    type="text"
                    value={tempo}
                    onChange={(e) => setTempo(e.target.value)}
                    onBlur={() => {
                      if (tempo !== (song.tempo || '')) {
                        handleSaveField('tempo', tempo);
                      }
                    }}
                    placeholder="slow, upbeat..."
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    onBlur={() => {
                      const newTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
                      const oldTags = song.tags || [];
                      if (JSON.stringify(newTags) !== JSON.stringify(oldTags)) {
                        handleSaveField('tags', newTags);
                      }
                    }}
                    placeholder="love, betrayal, flex..."
                  />
                </div>
              </div>
            </div>

            {/* Accepted thoughts */}
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Building Blocks
              </h2>
              <SongThoughtList thoughts={attachedThoughts} songId={song.id} />
            </div>

            {/* Verse draft */}
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Verse Draft
              </h2>
              <textarea
                value={verseDraft}
                onChange={(e) => setVerseDraft(e.target.value)}
                onBlur={() => {
                  if (verseDraft !== (song.verse_draft || '')) {
                    handleSaveField('verse_draft', verseDraft);
                  }
                }}
                placeholder="Start writing your verse here. Use the building blocks above as inspiration..."
                rows={12}
                className="resize-y font-mono text-sm leading-relaxed"
              />
            </div>
          </div>

          {/* Right column: Thought stream */}
          <div className="lg:col-span-2 space-y-6">
            {/* Add thought for this song */}
            <div className="bg-card border border-border rounded-lg p-4">
              <h3 className="text-sm font-medium text-foreground mb-3">
                Add thought to this song
              </h3>
              <ThoughtCapture
                songId={song.id}
                placeholder="A line, word, or idea for this song..."
                onSuccess={() => router.refresh()}
              />
            </div>

            {/* Suggested thoughts */}
            {suggestedThoughts.length > 0 && (
              <div className="bg-card border border-border rounded-lg p-4">
                <h3 className="text-sm font-medium text-foreground mb-3">
                  Suggested thoughts
                </h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Raw thoughts that might fit this song. Attach them or keep them general.
                </p>
                <div className="space-y-3">
                  {suggestedThoughts.map((thought) => (
                    <ThoughtCard
                      key={thought.id}
                      thought={thought}
                      variant="compact"
                      onAttach={() => handleAttachSuggested(thought.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">Delete song?</h3>
            <p className="text-sm text-muted-foreground mb-6">
              This will permanently delete &quot;{song.title}&quot; and remove all thought links.
              The thoughts themselves will remain in your inbox.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-sm bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

