import { getSongs, getRecentThoughts } from '@/lib/actions';
import { HomeClient } from './HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [songs, recentThoughts] = await Promise.all([
    getSongs(),
    getRecentThoughts(8),
  ]);

  return <HomeClient initialSongs={songs} initialThoughts={recentThoughts} />;
}
