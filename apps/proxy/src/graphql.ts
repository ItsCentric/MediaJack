type AnilistError = {
  message: string;
  status: number;
  locations: { line: number; column: number }[];
};

export interface AnilistResponse<T> {
  data: T | null;
  errors?: AnilistError[];
}

export const animeSearchQuery = `
query Page($search: String) {
  Page(perPage: 10) {
    media(search: $search, type: ANIME, format_not: MUSIC, isAdult: false) {
      id
      title {
        english
        romaji
        native
      }
      coverImage {
        medium
      }
      seasonYear
      format
      episodes
    }
  }
}
`;

export const animeDetailsQuery = `
query($mediaId: Int)  {
  Media (type: ANIME, id: $mediaId, isAdult: false) {
    id
    title {
      english
      native
      romaji
    }
    coverImage {
      medium
    }
    bannerImage
    description
    episodes
    genres
    weightedScore
    studios {
      nodes {
        name
        isAnimationStudio
      }
    }
    staff {
      edges {
        role
        node {
          image {
            medium
          }
          name {
            full
          }
        }
      }
    }
    startDate {
      day
      month
      year
    }
    status
    streamingEpisodes {
      title
      thumbnail
      site
      url
    }
    characters {
      edges {
        voiceActorRoles(language: JAPANESE) {
          voiceActor {
            image {
              medium
            }
            name {
              full
            }
          }
        }
        node {
          name {
            full
          }
        }
      }
    }
    externalLinks {
      type
      url
      site
      icon
    }
    trailer {
      id
      site
    }
    duration
    airingSchedule {
      nodes {
        episode
        airingAt
      }
    }
    relations {
      edges {
        relationType
        node {
          id
          format
          type
        }
      }
    }
    idMal
  }
}
`;
