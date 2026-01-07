import { notFound } from 'next/navigation';
import { getSong, getSongThoughts, getSuggestedThoughtsForSong } from '@/lib/actions';
import { SongDetailClient } from './SongDetailClient';

export const dynamic = 'force-dynamic';

interface SongPageProps {
  params: Promise<{ id: string }>;
}

export default async function SongPage({ params }: SongPageProps) {
  const { id } = await params;
  
  const [song, attachedThoughts, suggestedThoughts] = await Promise.all([
    getSong(id),
    getSongThoughts(id),
    getSuggestedThoughtsForSong(id),
  ]);

  if (!song) {
    notFound();
  }

  return (
    <SongDetailClient
      song={song}
      attachedThoughts={attachedThoughts}
      suggestedThoughts={suggestedThoughts}
    />
  );
}

