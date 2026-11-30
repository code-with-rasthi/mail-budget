// Stand-in for posts that would come from the posts API.
// Images are generated SVGs so the playground works offline.
const cover = (h1: number, h2: number, shape: number) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h1} 55% 62%)"/><stop offset="1" stop-color="hsl(${h2} 50% 38%)"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/>${
      shape % 3 === 0
        ? `<circle cx="560" cy="200" r="140" fill="#fff" fill-opacity=".18"/><circle cx="250" cy="360" r="90" fill="#fff" fill-opacity=".12"/>`
        : shape % 3 === 1
          ? `<rect x="120" y="120" width="300" height="300" rx="24" fill="#fff" fill-opacity=".15" transform="rotate(-12 270 270)"/><rect x="470" y="90" width="200" height="200" rx="18" fill="#fff" fill-opacity=".18"/>`
          : `<path d="M0 380 C 200 300, 380 460, 800 330 L 800 500 L 0 500 Z" fill="#fff" fill-opacity=".18"/><path d="M0 300 C 260 220, 420 380, 800 260 L 800 500 L 0 500 Z" fill="#fff" fill-opacity=".1"/>`
    }</svg>`
  );

export type MockPost = { title: string; excerpt: string; date: string; paid: boolean; author: string; image: string };

export const MOCK_POSTS: MockPost[] = [
  { title: "Why rates are finally falling", excerpt: "What the central bank said, and what it means for your mortgage over the next twelve months.", date: "Nov 28", paid: false, author: "Ana Ruiz", image: cover(205, 225, 0) },
  { title: "The quiet chip shortage", excerpt: "Car makers are cutting orders again. Here's who wins, who loses, and why it's happening now.", date: "Nov 27", paid: true, author: "Sam Okafor", image: cover(265, 290, 1) },
  { title: "Five charts on the housing market", excerpt: "Prices, rents and the one number nobody is watching closely enough.", date: "Nov 26", paid: false, author: "Ana Ruiz", image: cover(150, 175, 2) },
  { title: "Inside the new climate deal", excerpt: "The fine print behind this week's headline, and the three clauses that matter most.", date: "Nov 25", paid: true, author: "Lena Park", image: cover(95, 130, 0) },
  { title: "A week without a phone", excerpt: "One reader's experiment, what changed, and what didn't.", date: "Nov 24", paid: false, author: "Sam Okafor", image: cover(20, 350, 1) },
  { title: "Weekend reading list", excerpt: "Seven long reads worth your Saturday morning.", date: "Nov 22", paid: false, author: "Lena Park", image: cover(35, 15, 2) },
  { title: "How the archive works", excerpt: "Every issue, searchable, forever. A short tour.", date: "Nov 21", paid: false, author: "Ana Ruiz", image: cover(185, 200, 0) },
  { title: "Members' Q&A", excerpt: "Your questions about the year ahead, answered.", date: "Nov 20", paid: true, author: "Lena Park", image: cover(320, 280, 1) },
];
