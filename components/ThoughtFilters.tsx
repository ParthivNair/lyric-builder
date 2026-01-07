'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

export function ThoughtFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentStatus = searchParams.get('status') || '';
  const currentOrigin = searchParams.get('origin') || '';
  const currentSearch = searchParams.get('search') || '';

  const updateFilters = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/thoughts?${params.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="flex flex-wrap gap-3 p-4 bg-card border border-border rounded-lg">
      {/* Status filter */}
      <div className="flex-1 min-w-[150px]">
        <label htmlFor="status" className="block text-xs text-muted-foreground mb-1.5">
          Status
        </label>
        <select
          id="status"
          value={currentStatus}
          onChange={(e) => updateFilters('status', e.target.value)}
          className="h-10"
        >
          <option value="">All statuses</option>
          <option value="raw">Raw</option>
          <option value="suggested">Suggested</option>
          <option value="attached">Attached</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Origin filter */}
      <div className="flex-1 min-w-[150px]">
        <label htmlFor="origin" className="block text-xs text-muted-foreground mb-1.5">
          Origin
        </label>
        <select
          id="origin"
          value={currentOrigin}
          onChange={(e) => updateFilters('origin', e.target.value)}
          className="h-10"
        >
          <option value="">All origins</option>
          <option value="general">General</option>
          <option value="song_scoped">Song scoped</option>
        </select>
      </div>

      {/* Search */}
      <div className="flex-[2] min-w-[200px]">
        <label htmlFor="search" className="block text-xs text-muted-foreground mb-1.5">
          Search
        </label>
        <input
          type="search"
          id="search"
          value={currentSearch}
          onChange={(e) => updateFilters('search', e.target.value)}
          placeholder="Search thoughts..."
          className="h-10"
        />
      </div>

      {/* Clear filters */}
      {(currentStatus || currentOrigin || currentSearch) && (
        <div className="flex items-end">
          <button
            onClick={() => router.push('/thoughts')}
            className="h-10 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

