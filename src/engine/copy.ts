import type { IndustryId, SpecimenCopy } from './types';

interface CopyTemplate {
  brandName: string;
  nav: string[];
  eyebrow: [string, string];
  headline: [string, string];
  subheadline: [string, string];
  body: string;
  ctas: [[string, string], [string, string]];
  statValue: string;
  statLabel: string;
  caption: string;
}

/**
 * Demo copy built for each industry so the specimen reads like a real brand
 * rather than lorem ipsum. Users can edit every field in the live specimen.
 */
export const COPY_TEMPLATES: Record<IndustryId, CopyTemplate> = {
  technology: {
    brandName: 'Northstar Labs',
    nav: ['Platform', 'Solutions', 'Developers', 'Company'],
    eyebrow: ['Platform 2.0', 'Built for scale'],
    headline: ['Built for what’s next.', 'Make complexity feel simple.'],
    subheadline: ['Infrastructure for teams building the next decade of software.', 'One platform for the products, data and decisions that move your business.'],
    body: 'From first prototype to global rollout, Northstar keeps product, engineering and operations moving in the same direction — clearly, securely and at pace.',
    ctas: [['Start building', 'Talk to engineering'], ['Explore the platform', 'Book a demo']],
    statValue: '99.99%', statLabel: 'platform uptime', caption: 'Trusted by product teams in 42 countries.',
  },
  saas: {
    brandName: 'Plainwork',
    nav: ['Product', 'Workflows', 'Pricing', 'Customers'],
    eyebrow: ['The calm workspace', 'New: Automations'],
    headline: ['Less busywork. More momentum.', 'Every team, in step.'],
    subheadline: ['One calm place for projects, docs and the conversations between them.', 'Plan, build and ship without chasing updates across five different tools.'],
    body: 'Plainwork brings briefs, tasks and decisions into one shared rhythm, so every team knows what matters now — and what simply needs to happen next.',
    ctas: [['Try it free', 'Book a walkthrough'], ['Start a workspace', 'See customer stories']],
    statValue: '6.4 hrs', statLabel: 'saved per person, monthly', caption: 'No credit card. Set up in under five minutes.',
  },
  ai: {
    brandName: 'Latent',
    nav: ['Models', 'Research', 'Safety', 'Docs'],
    eyebrow: ['Applied intelligence', 'Research preview'],
    headline: ['Intelligence, with intent.', 'AI that shows its work.'],
    subheadline: ['Models that reason in the open and stay accountable to the people who use them.', 'Capable systems for teams that need answers they can inspect, trust and explain.'],
    body: 'Latent builds foundation models with traceable reasoning and clear boundaries — powerful enough for real work, transparent enough to put your name on.',
    ctas: [['Read the research', 'Try the API'], ['Explore the models', 'Talk to us']],
    statValue: '94%', statLabel: 'citations verified by reviewers', caption: 'Evaluated openly. Deployed responsibly.',
  },
  fintech: {
    brandName: 'Northline',
    nav: ['Accounts', 'Payments', 'Forecasts', 'Company'],
    eyebrow: ['Money, in focus', 'Business finance'],
    headline: ['Money, made legible.', 'Finance, finally fluent.'],
    subheadline: ['A clearer way to move, manage and grow your money.', 'Accounts, payments and forecasts that speak the same language.'],
    body: 'Northline brings balances, invoices and cash-flow forecasts into one calm view — so every decision is grounded in what is true today and what is possible next.',
    ctas: [['Open an account', 'See how it works'], ['Explore Northline', 'Book a demo']],
    statValue: '$2.4B', statLabel: 'settled every month', caption: 'Regulated wherever your business grows.',
  },
  banking: {
    brandName: 'Meridian',
    nav: ['Personal', 'Business', 'Private', 'About'],
    eyebrow: ['Private banking', 'Since 1924'],
    headline: ['Banking, built on trust.', 'Steady hands. Modern banking.'],
    subheadline: ['A century of prudence, rebuilt for the pace of now.', 'Your money, managed with the care it deserves.'],
    body: 'Meridian pairs seasoned advisers with straightforward digital tools, giving families and founders a bank that is always within reach and never difficult to understand.',
    ctas: [['Book an appointment', 'Explore accounts'], ['Open an account', 'Meet your adviser']],
    statValue: '100 yrs', statLabel: 'of client stewardship', caption: 'Deposits protected. Advice always personal.',
  },
  finance: {
    brandName: 'Arbor Capital',
    nav: ['Approach', 'Strategies', 'Insights', 'Contact'],
    eyebrow: ['Independent since 2006', 'Capital with a long view'],
    headline: ['Clarity, compounded.', 'Capital with a clear view.'],
    subheadline: ['Patient capital and precise advice for ambitious businesses.', 'Thoughtful investment for founders playing a longer game.'],
    body: 'Arbor works with a small number of companies each year, combining rigorous research with straight answers — so leaders can make their most important decisions with conviction.',
    ctas: [['Read our approach', 'Meet the team'], ['Explore strategies', 'Request a meeting']],
    statValue: '18 yrs', statLabel: 'average partnership horizon', caption: 'Independent advice. Aligned interests.',
  },
  web3: {
    brandName: 'Tessera',
    nav: ['Protocol', 'Ecosystem', 'Builders', 'Governance'],
    eyebrow: ['Open settlement', 'Mainnet live'],
    headline: ['Own the open network.', 'Value, without borders.'],
    subheadline: ['A verifiable ledger for digital ownership, built in the open.', 'Fast, low-cost settlement for everything the internet creates next.'],
    body: 'Tessera is a community-governed protocol for moving and proving ownership of digital assets — transparent by design, audited in public, and open to anyone with an idea.',
    ctas: [['Read the docs', 'Join the community'], ['Start building', 'View governance']],
    statValue: '0.001s', statLabel: 'median settlement time', caption: 'Audited by three independent firms.',
  },
  healthcare: {
    brandName: 'Lumen Health',
    nav: ['Care', 'Clinicians', 'Coverage', 'Resources'],
    eyebrow: ['Whole-person care', 'Now accepting patients'],
    headline: ['Care, carefully considered.', 'Health that listens first.'],
    subheadline: ['A calmer, more connected path to feeling well.', 'Primary care built around your life, not our waiting room.'],
    body: 'Lumen brings doctors, nurses and mental-health specialists together around one shared plan, with same-week visits and messages answered by real people.',
    ctas: [['Become a patient', 'Find a clinician'], ['Book a first visit', 'See how it works']],
    statValue: '4.9 / 5', statLabel: 'average patient rating', caption: 'Most insurance accepted. Virtual visits available.',
  },
  education: {
    brandName: 'Fieldnote',
    nav: ['Courses', 'Mentors', 'For Teams', 'Sign in'],
    eyebrow: ['Learn by doing', 'Spring cohort open'],
    headline: ['A better way to learn.', 'Curiosity, well taught.'],
    subheadline: ['Courses, mentors and tools for people who learn by doing.', 'Practical education for the work you want to do next.'],
    body: 'Fieldnote pairs short, rigorous lessons with real projects and weekly time with working practitioners — so new skills stick long after the course ends.',
    ctas: [['Explore courses', 'Meet your mentors'], ['Apply for spring', 'Browse the catalogue']],
    statValue: '87%', statLabel: 'finish what they start', caption: 'Part-time friendly. Built for working adults.',
  },
  fashion: {
    brandName: 'Marlowe',
    nav: ['New in', 'Womenswear', 'Menswear', 'Journal'],
    eyebrow: ['Spring / Summer', 'The new collection'],
    headline: ['Form follows feeling.', 'Cut for the way you move.'],
    subheadline: ['Considered pieces in natural cloth, made to be worn on repeat.', 'A quieter wardrobe, designed season after season in small runs.'],
    body: 'Marlowe makes everyday clothes with the attention usually saved for occasion wear: honest fabrics, generous cuts and details you notice on the hundredth wear.',
    ctas: [['Shop the collection', 'Book a fitting'], ['Discover new in', 'Read the journal']],
    statValue: '100%', statLabel: 'natural fibres, traced to source', caption: 'Complimentary alterations at every studio.',
  },
  luxury: {
    brandName: 'Maison Orée',
    nav: ['Collections', 'Ateliers', 'Savoir-faire', 'Private salon'],
    eyebrow: ['Maison Orée', 'Édition No. 12'],
    headline: ['Made slowly. Kept forever.', 'The quiet of true luxury.'],
    subheadline: ['Objects of lasting value, shaped by hand in our own ateliers.', 'A rare house where time, material and touch are never rushed.'],
    body: 'Each Maison Orée piece begins with a single hide or block of marble and passes through the hands of one artisan — never a production line, never a compromise.',
    ctas: [['Explore the edition', 'Book a private viewing'], ['Discover the maison', 'Visit an atelier']],
    statValue: '48 hrs', statLabel: 'of handwork in every piece', caption: 'Numbered editions. Restored for life.',
  },
  ecommerce: {
    brandName: 'Goodday',
    nav: ['Shop', 'Collections', 'Journal', 'Help'],
    eyebrow: ['Everyday essentials', 'Free shipping over $60'],
    headline: ['Everyday, upgraded.', 'Small things. Done well.'],
    subheadline: ['Home, kitchen and desk essentials that make ordinary days feel considered.', 'Useful objects, fairly priced and built to last more than a season.'],
    body: 'Goodday works directly with small makers to bring well-designed essentials to your door — fewer, better things, chosen to earn their place in daily life.',
    ctas: [['Shop bestsellers', 'Explore collections'], ['Find your essentials', 'Read our story']],
    statValue: '4.8 ★', statLabel: 'from 12,000+ reviews', caption: '30-day returns. Carbon-neutral delivery.',
  },
  gaming: {
    brandName: 'Riftline',
    nav: ['Games', 'Worlds', 'Community', 'News'],
    eyebrow: ['Season 04', 'Now live'],
    headline: ['Enter the next level.', 'Worlds worth getting lost in.'],
    subheadline: ['Story-rich worlds, competitive arenas and a community that builds them with us.', 'New season, new maps, new reasons to stay up too late.'],
    body: 'Riftline makes games for players who love mastery: responsive controls, deep systems and worlds that reward curiosity long after the credits roll.',
    ctas: [['Play free now', 'Watch the trailer'], ['Join the season', 'Explore worlds']],
    statValue: '48M', statLabel: 'players across the rift', caption: 'Cross-play on console, PC and cloud.',
  },
  consulting: {
    brandName: 'Field & Form',
    nav: ['Practice', 'Sectors', 'Insights', 'Careers'],
    eyebrow: ['Strategy & organisation', 'Independent advisory'],
    headline: ['Clarity before action.', 'Hard problems. Clear thinking.'],
    subheadline: ['We help leadership teams turn ambiguity into a plan they can execute.', 'Senior counsel for moments when the next decision really matters.'],
    body: 'Field & Form is a small senior team of strategists, operators and designers. We stay close to the work, tell you what we actually think, and leave your team stronger.',
    ctas: [['Start a conversation', 'Read our thinking'], ['Meet the practice', 'View case studies']],
    statValue: '12 wks', statLabel: 'from brief to working strategy', caption: 'Senior-led. No hand-offs to juniors.',
  },
  creative: {
    brandName: 'Common Practice',
    nav: ['Work', 'Studio', 'Services', 'Contact'],
    eyebrow: ['Independent studio', 'Brand & digital'],
    headline: ['Ideas with a point of view.', 'Brands people remember.'],
    subheadline: ['Strategy, identity and digital craft for ambitious teams.', 'We make brands that are impossible to mistake for anyone else.'],
    body: 'Common Practice is a compact studio of strategists, designers and writers. We work with a few partners each year, from first idea to the last line of code.',
    ctas: [['Start a project', 'See our work'], ['View selected work', 'Meet the studio']],
    statValue: '11', statLabel: 'years independent, by choice', caption: 'Currently booking projects for next quarter.',
  },
  hospitality: {
    brandName: 'Solenne',
    nav: ['Rooms', 'Dining', 'Spa', 'Offers'],
    eyebrow: ['Casa Solenne', 'Coastal retreat'],
    headline: ['A place to return to.', 'Stay a little longer.'],
    subheadline: ['A 24-room house on the Ligurian coast, run with warmth and a light touch.', 'Slow mornings, long lunches and the sea at the end of the garden.'],
    body: 'Solenne is a restored villa with quiet rooms, a kitchen that follows the market and a terrace where nothing is scheduled except sunset.',
    ctas: [['Book your stay', 'Explore the house'], ['Check availability', 'View seasonal offers']],
    statValue: '24', statLabel: 'rooms, each with a sea view', caption: 'Open April to October. Dogs welcome.',
  },
  media: {
    brandName: 'Broadside',
    nav: ['Latest', 'Ideas', 'Culture', 'Subscribe'],
    eyebrow: ['Independent journal', 'Issue 38'],
    headline: ['Stories that stay with you.', 'The world, in full.'],
    subheadline: ['Independent reporting and considered ideas, published every weekday.', 'Slow journalism for readers who would rather understand than scroll.'],
    body: 'Broadside commissions writers, photographers and illustrators to look beyond the headline — and gives each story the space and design it deserves.',
    ctas: [['Read the latest', 'Become a member'], ['Explore the issue', 'Subscribe today']],
    statValue: '38', statLabel: 'issues, still reader-funded', caption: 'No ads. No paywalls on public-interest stories.',
  },
  realestate: {
    brandName: 'North & Oak',
    nav: ['Properties', 'Neighbourhoods', 'Advisors', 'Journal'],
    eyebrow: ['North & Oak', 'Now showing'],
    headline: ['Space to become.', 'Find your corner of the city.'],
    subheadline: ['Homes with good bones and rooms that grow with you.', 'Thoughtful property advisory for buyers who care how a place feels.'],
    body: 'North & Oak represents a small collection of architect-designed homes, pairing careful research with honest advice on neighbourhoods, renovations and value.',
    ctas: [['Browse properties', 'Book a viewing'], ['Meet our advisors', 'Request a valuation']],
    statValue: '1 in 4', statLabel: 'homes placed before listing', caption: 'Licensed in residential sales and advisory.',
  },
};

export function buildSpecimenCopy(industry: IndustryId, variant: number): SpecimenCopy {
  const index = variant % 2 === 0 ? 0 : 1;
  const template = COPY_TEMPLATES[industry] ?? COPY_TEMPLATES.creative;
  return {
    brandName: template.brandName,
    nav: [...template.nav],
    eyebrow: template.eyebrow[index],
    headline: template.headline[index],
    subheadline: template.subheadline[index],
    body: template.body,
    primaryCta: template.ctas[index][0],
    secondaryCta: template.ctas[index][1],
    statValue: template.statValue,
    statLabel: template.statLabel,
    caption: template.caption,
  };
}
