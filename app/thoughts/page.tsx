import { Suspense } from 'react';
import { getThoughts } from '@/lib/actions';
import { ThoughtsClient } from './ThoughtsClient';
import type { Thought } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface ThoughtsPageProps {
  searchParams: Promise<{
    status?: Thought['status'];
    origin?: Thought['origin'];
    search?: string;
  }>;
}

async function ThoughtsContent({ searchParams }: ThoughtsPageProps) {
  const params = await searchParams;
  const thoughts = await getThoughts({
    status: params.status,
    origin: params.origin,
    search: params.search,
  });

  return <ThoughtsClient initialThoughts={thoughts} />;
}

export default function ThoughtsPage(props: ThoughtsPageProps) {
  return (
    <Suspense fallback={<ThoughtsLoading />}>
      <ThoughtsContent {...props} />
    </Suspense>
  );
}

function ThoughtsLoading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex items-center gap-2 text-muted-foreground">
        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span>Loading thoughts...</span>
      </div>
    </div>
  );
}

