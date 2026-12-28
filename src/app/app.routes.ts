import { Routes } from '@angular/router';
import { Home } from '../home/home';
import { Details } from '../details/details';
import { Search } from '../search/search';
import { Anime } from '../anime/anime';
import { Calendar } from '../calendar/calendar';
import { NotFound } from '../notfound/notfound';

export const routes: Routes = [
  {
    path: '',
    component: Home,
    data: {
      title: 'GruvAnime — Discover Anime and Manga',
      description:
        'Discover trending anime and manga, browse upcoming releases, read details, and explore recommendations on GruvAnime.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'GruvAnime',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://gruvanime.netlify.app/search/anime?keyword={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
    },
  },
  {
    path: 'search/:type',
    component: Search,
    data: {
      title: 'Search Anime and Manga | GruvAnime',
      description:
        'Search and filter anime and manga by genre, status, rating, score, and popularity on GruvAnime.',
    },
  },
  {
    path: 'anime/airing',
    component: Anime,
    data: {
      title: 'Airing Anime | GruvAnime',
      description: 'Browse currently airing anime ordered by popularity on GruvAnime.',
    },
  },
  {
    path: 'anime/upcoming',
    component: Anime,
    data: {
      title: 'Upcoming Anime | GruvAnime',
      description: 'Browse upcoming anime releases ordered by popularity on GruvAnime.',
    },
  },
  {
    path: 'anime/trending',
    component: Anime,
    data: {
      title: 'Trending Anime | GruvAnime',
      description: 'Browse the most popular and trending anime on GruvAnime.',
    },
  },
  {
    path: 'manga/complete',
    component: Anime,
    data: {
      title: 'Completed Manga | GruvAnime',
      description: 'Browse completed manga ordered by popularity on GruvAnime.',
    },
  },
  {
    path: 'manga/upcoming',
    component: Anime,
    data: {
      title: 'Upcoming Manga | GruvAnime',
      description: 'Browse upcoming manga releases on GruvAnime.',
    },
  },
  {
    path: 'manga/trending',
    component: Anime,
    data: {
      title: 'Trending Manga | GruvAnime',
      description: 'Browse the most popular and trending manga on GruvAnime.',
    },
  },
  {
    path: 'manga/:id',
    component: Details,
    data: {
      title: 'Manga Details | GruvAnime',
      description: 'View manga synopsis, score, genres, characters, and reviews on GruvAnime.',
    },
  },
  {
    path: 'anime/:id',
    component: Details,
    data: {
      title: 'Anime Details | GruvAnime',
      description: 'View anime synopsis, score, genres, characters, and reviews on GruvAnime.',
    },
  },
  {
    path: 'calendar',
    component: Calendar,
    data: {
      title: 'Anime Release Calendar | GruvAnime',
      description: 'Check the anime broadcasting schedule and upcoming episode releases on GruvAnime.',
    },
  },
  {
    path: '**',
    component: NotFound,
    data: {
      title: 'Page Not Found | GruvAnime',
      description: 'The page you are looking for could not be found on GruvAnime.',
      robots: 'noindex, follow',
    },
  },
];
