export interface Playlist {
  id: string;
  title: string;
  curator: string;
  tagline: string;
  genre: string;
  spotifyUri: string; // Spotify embed URI or ID
  spotifyUrl: string;
  coverImage?: string;
  tracksCount: string;
  fanbaseRank: string;
  status: "live" | "curating";
  bpm?: string;
  soundReferences?: string;
}
