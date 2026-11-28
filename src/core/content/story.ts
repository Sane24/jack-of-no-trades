// Almanac story pages. Page 1 unlocks on the first Understand. (The full Almanac arrives in M6.)

export interface StoryPage {
  sitter: string;
  page: number;
  title: string;
  text: string;
}

export const STORY_PAGES: readonly StoryPage[] = [
  {
    sitter: 'penhallow',
    page: 1,
    title: 'The Funeral',
    text: 'Adelaide Penhallow buried her husband on a Tuesday and was back at the card table by Friday. She told everyone it was for the company. She brought biscuits for the dealer, a shawl for the girl who sang, advice for every young man who lost a hand. Nobody asked for any of it. If you refuse her help, watch her hands: the needles stop, and something sharp comes into her play. She is not cruel. She is only afraid of being a woman nobody needs.',
  },
];

export function storyPage(sitter: string, page: number): StoryPage | undefined {
  return STORY_PAGES.find((p) => p.sitter === sitter && p.page === page);
}
