# Rap Builder

A minimal but polished web app for managing and organizing rap ideas, verses, and songs.

## Features

- **Songs**: Create song projects with concept notes, metadata (mood, tempo, tags), and verse drafts
- **Thoughts**: Capture raw ideas without needing to assign them to a song immediately
- **Smart Recommendations**: Get keyword-based suggestions for which songs a thought might fit
- **Flexible Workflow**: Attach thoughts to songs when you're ready, mark them as used, or keep them general

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Font**: JetBrains Mono

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase project

### Setup

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Create a `.env.local` file with your Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

3. Set up the database schema by running the SQL in `supabase/schema.sql` in your Supabase SQL Editor.

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
app/
├── page.tsx                    # Home: song list + thought capture
├── HomeClient.tsx              # Client component for home page
├── songs/[id]/
│   ├── page.tsx               # Song detail page
│   └── SongDetailClient.tsx   # Client component for song details
├── thoughts/
│   ├── page.tsx               # Thoughts backlog page
│   └── ThoughtsClient.tsx     # Client component for thoughts
└── api/
    └── recommend-songs/
        └── route.ts           # Recommendation API endpoint

components/
├── SongCard.tsx               # Song preview card
├── ThoughtCard.tsx            # Thought display card
├── NewSongModal.tsx           # Modal for creating songs
├── ThoughtCapture.tsx         # Quick thought input + recommendation panel
├── RecommendPanel.tsx         # Song suggestion checkboxes
├── SongThoughtList.tsx        # List of thoughts attached to a song
├── ThoughtFilters.tsx         # Filters for thoughts page
├── SongSelector.tsx           # Modal for attaching thoughts to songs
└── index.ts                   # Barrel exports

lib/
├── db.ts                      # Supabase client initialization
├── types.ts                   # TypeScript interfaces
└── actions.ts                 # Server actions for data mutations
```

## Data Model

### Songs
- `title`: Song name
- `note`: Brain dump / concept description
- `status`: draft | in_progress | finished
- `mood`, `tempo`: Optional metadata
- `tags`: Array of labels
- `verse_draft`: Working verse content

### Thoughts
- `text`: The raw idea
- `origin`: general | song_scoped
- `status`: raw | suggested | attached | archived
- `poetry_devices`: Labels for literary devices (future AI feature)
- `topics`: Thematic labels
- `priority`: For surfacing important thoughts

### Song-Thought Links
- `relation_type`: candidate | used | rejected

## Recommendation System

The current implementation uses naive keyword matching:

1. Tokenizes thought text into words
2. Matches against song titles, notes, and tags
3. Returns top 5 songs with overlapping keywords

**TODO**: Replace with AI-powered recommendations:
- Use embeddings for semantic similarity
- Detect poetry devices (rhyme, alliteration, etc.)
- Match mood and themes intelligently

## Usage Tips

1. **Quick capture**: Use the Quick Thought box on the home page to dump ideas fast
2. **Safe dumping ground**: Thoughts never require immediate assignment
3. **Recommendation flow**: After saving a thought, you'll see suggested songs based on keywords
4. **Song workspace**: Use the song detail page to organize thoughts, mark them as used, and draft verses
5. **Backlog management**: Use the Thoughts page to work through unattached ideas

## License

MIT
