const paths = {
  laptop: 'M4 16V5h16v11M2 18h20l-2 2H4z',
  desktop: 'M3 4h18v13H3zM12 17v4M8 21h8',
  phone: 'M7 2h10v20H7zM11 19h2',
  tablet: 'M4 3h16v18H4zM11 18h2',
  printer: 'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1',
  list: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  logout: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
  refresh: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
  check: 'M4 12l5 5L20 6',
  tool: 'M21 6a6 6 0 0 1-8 7L6 21l-3-3 8-8a6 6 0 0 1 7-8l-4 4 4 4z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  alert: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6m0 3v.2',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21c1-4 4-6 8-6s7 2 8 6',
  cost: 'M9 3v18a10 10 0 0 0 10-10M5 10l10-4M5 14l10-4',
  home: 'M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
  users: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21c1-4 3.5-6 8-6s7 2 8 6M16 4.3a4 4 0 0 1 0 7.4M19 15.4c1.5.9 2.5 2.8 3 5.6',
  shield: 'M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6zM9 12l2 2 4-4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  card: 'M2 6h20v12H2zM2 10h20M6 15h4',
  audit: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
};

export default function Icon({ name }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}
