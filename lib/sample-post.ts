// The article shown inside email templates while editing and previewing.
// When a campaign is sent, the real post replaces it.
import { MOCK_POSTS } from "./mock-posts";

export type EmailPost = {
  title: string;
  subtitle: string;
  author: string;
  date: string;
  cover: string;
  /** Body HTML. `<!--paywall-->` marks where free readers stop. */
  bodyHtml: string;
  paid: boolean;
};

export const SAMPLE_POST: EmailPost = {
  title: MOCK_POSTS[0].title,
  subtitle: "What the central bank said, and what it means for your mortgage over the next twelve months.",
  author: MOCK_POSTS[0].author,
  date: "Monday, 30 November",
  cover: MOCK_POSTS[0].image,
  paid: true,
  bodyHtml: [
    "<p>For the first time in two years, the central bank cut its main rate on Thursday, by a quarter of a point. The decision was expected, but the language around it was not.</p>",
    "<h2>What changed</h2>",
    "<p>Inflation has been inside the target range for four months. Wage growth is slowing. The bank said it now sees <strong>more risk in waiting than in moving</strong>.</p>",
    "<ul><li>Main rate: 4.25% → 4.00%</li><li>Next decision: January 29</li><li>Two more cuts priced in for next year</li></ul>",
    "<!--paywall-->",
    "<h2>What it means for you</h2>",
    "<p>If you're on a tracker mortgage, your payment drops next month. Fixed-rate borrowers coming off deals in spring should start comparing offers now: lenders have already priced in the next cut.</p>",
    "<blockquote>The bank is turning, slowly. The question is no longer if, but how fast.</blockquote>",
    "<p>We'll be back tomorrow with the chart that explains why house prices haven't moved yet.</p>",
  ].join(""),
};
