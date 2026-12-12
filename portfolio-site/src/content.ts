/**
 * EVERYTHING THE SITE SAYS LIVES HERE.
 * Edit this file to update your projects, experience, skills or links; the page
 * rebuilds itself from it.
 */

/**
 * WHICH PROJECTS ARE SHOWN ON THE SITE.
 * true = shown, false = hidden. Change the word, save, and the site updates.
 * (Hidden projects stay in the list below, ready to switch back on.)
 */
export const showOnSite: Record<string, boolean> = {
  'ai-cost-model': true,
  'aws-cloud-cost-model': true,
  'saas-operating-model': true,
  'sales-commission-calculator': true,
  'community-property-model': true,
  greenlight: false, // Paused: active work in my current role.
};

export const profile = {
  name: 'Marc Fuentes',
  headline: 'Financial Planning & Analysis · CFA Program Candidate',
  location: 'Greater Vancouver, BC',
  // A draft intro in my words. Rewrite it in your own voice.
  intro:
    'I turn “what if we…” into a model you can actually click through. I work in FP&A, building forecasts, unit economics and the occasional spreadsheet that’s grown a little too ambitious, so leaders can make the call with real numbers behind it.',
  current: 'FP&A and Systems Analyst at Novarc Technologies, tinkering with systems and teaching the forecast to update itself.',
  links: {
    linkedin: 'https://www.linkedin.com/in/marc-christian-fuentes',
    github: 'https://github.com/marc-christian-fuentes',
  },
};

/**
 * THE NOTE BESIDE YOUR NAME at the top of the page: a taped-up sticky note.
 * Once a visitor moves the mouse or scrolls, it folds in three and shows the
 * `folded` line, which links to Selected work. Hovering opens it again.
 * Set `show` to false to hide it. The word in `highlight` is red and underlined.
 */
export const availability = {
  show: true,
  before: '',
  highlight: 'not',
  after: ' currently looking for\u00a0a\u00a0role', // \u00a0 keeps "a role" together on one line
  aside: '…but always happy to swap notes on what i’ve picked up so far. coffee’s on me.',
  folded: '…in the meantime, feel free to browse my selected work',
};

/** The short facts beside your name at the top of the page. */
export const credentials = [
  { value: '5+ years', label: 'in FP&A and financial analysis' },
  { value: 'CFA', label: 'Program candidate' },
  { value: 'BCom', label: 'Finance, University of Saskatchewan' },
];

/** What you do, in the “Expertise” section. */
export const expertise = [
  {
    title: 'Planning and forecasting',
    text: 'Budgets and rolling forecasts that tie the plan to the P&L, plus the variance story for when they don’t.',
  },
  {
    title: 'Financial modelling',
    text: 'Driver-based models and scenarios, built so the next person can audit them without a decoder ring.',
  },
  {
    title: 'Sales and compensation analytics',
    text: 'Commission plans people actually trust, and the data on which customers are worth chasing.',
  },
  {
    title: 'M&A integration',
    text: 'Folding newly acquired teams into one planning and reporting rhythm without losing a month-end.',
  },
  {
    title: 'Finance systems',
    text: 'Automating the reports nobody wants to build by hand.',
  },
];

/**
 * YOUR PROJECTS. The page shows them in this order (first one is featured).
 * Turn each on or off in `showOnSite` at the top of this file.
 * To add one, copy a block below, change the words and links, and drop a
 * screenshot into public/projects/ (any size works; 16:10 looks best).
 * Leave liveUrl out if a project doesn't have one. codeUrl is kept for
 * reference but not shown on the site.
 */
export interface Project {
  slug: string;
  name: string;
  /** Small label above the name, e.g. “Interactive model”. */
  kind: string;
  /** The one-line hook shown under the name. */
  tagline: string;
  year: string;
  summary: string;
  highlights: string[];
  stack: string[];
  image: string;
  imageAlt: string;
  liveUrl?: string;
  liveLabel?: string;
  codeUrl?: string;
  note?: string;
}

export const projects: Project[] = [
  {
    slug: 'ai-cost-model',
    name: 'AI Implementation Cost Model',
    kind: 'Interactive model',
    tagline: 'What will AI actually cost your team?',
    year: '2026',
    summary:
      'An interactive model that prices out what it would cost a team to use AI every day, comparing 17 models from Anthropic, OpenAI, Google, xAI and DeepSeek, and weighing that cost against the time it saves.',
    highlights: [
      'Describe the team (role, headcount, region, working hours, prompt efficiency and work intensity) and see the monthly bill for every model side by side.',
      'Goes past list prices: prompt caching, batch and off-peak discounts, long-context surcharges, local currency and tax, plus total cost of ownership against the value of time saved.',
      'Downloads a live Excel workbook: a dashboard with five native charts, editable inputs and a sensitivity sheet, where every figure is a formula that mirrors the on-screen calculation.',
      'Shareable links to any scenario. Runs entirely in the browser with no server.',
    ],
    stack: ['JavaScript', 'Chart.js', 'JSZip', 'Excel (.xlsx)', 'Vercel'],
    image: '/projects/ai-cost-model.jpg',
    imageAlt: 'AI Implementation Cost Model: team inputs on the left and a bar chart of monthly AI cost by model.',
    liveUrl: 'https://ai-cost-model-nine.vercel.app',
    liveLabel: 'Try the model',
    codeUrl: 'https://github.com/marc-christian-fuentes/ai-cost-model',
    note: 'Prices as of December 2026. Always confirm current rates with each provider.',
  },
  {
    slug: 'aws-cloud-cost-model',
    name: 'AWS Cloud Cost Model',
    kind: 'Interactive model',
    tagline: 'What does it cost to run each customer on AWS?',
    year: '2026',
    summary:
      'A monthly forecast of AWS cost of revenue and gross margin for a subscription software business, broken down by customer, hosting region and package, so pricing and margin decisions rest on what each customer actually costs to serve.',
    highlights: [
      'Every input is editable: pricing, growth drivers, the customer list, AWS rates by region and a cloud bill tracker. Each output updates instantly.',
      'A dashboard, annual summary and monthly P&L, with gross margin, cloud-only margin and exit ARR by fiscal year, region and package. The fiscal year-end is configurable.',
      'A deal pricer that tests a new customer’s price against its AWS cost before it’s signed.',
      'Downloads a live Excel workbook with every formula, chart and check intact, matched to the app’s numbers to under a cent.',
    ],
    stack: ['React', 'TypeScript', 'Recharts', 'Excel (.xlsx)', 'Vercel'],
    image: '/projects/aws-cloud-cost-model.jpg',
    imageAlt: 'AWS Cloud Cost Model dashboard: revenue, gross profit, gross margin and exit ARR for the selected fiscal year.',
    liveUrl: 'https://cloud-cogs-model.vercel.app',
    liveLabel: 'Try the model',
    note: 'All companies and figures are illustrative. AWS prices are indicative list prices as of December 2026.',
  },
  {
    slug: 'saas-operating-model',
    name: 'SaaS Operating Model',
    kind: 'Interactive model',
    tagline: 'From bookings to a three-statement forecast',
    year: '2026',
    summary:
      'A full operating model for a subscription software business: customer contracts and a bookings plan flow through people, every operating cost, cost of revenue, capex and tax into a monthly P&L, balance sheet and cash flow, with cash runway and fundraising on top.',
    highlights: [
      'Built from the ground up: person-by-person headcount with raises, bonus and attrition, plus marketing, travel, software, facilities, consulting and R&D cost builds.',
      'Load monthly actuals and the forecast rolls forward from the real balance sheet. Switch between fiscal and calendar years, a 1, 3 or 5-year horizon, and four currencies.',
      'SaaS metrics (ARR, net and gross retention, CAC payback, burn multiple, Rule of 40) and a runway alert that says when to start raising.',
      'Downloads a live, formula-driven Excel model that ties to the app to the dollar.',
    ],
    stack: ['React', 'TypeScript', 'Recharts', 'Excel (.xlsx)', 'Vercel'],
    image: '/projects/saas-operating-model.jpg',
    imageAlt: 'SaaS Operating Model dashboard: ending ARR, revenue, EBITDA, cash low point, runway and renewal alerts.',
    liveUrl: 'https://saas-operating-model.vercel.app',
    liveLabel: 'Try the model',
    note: 'All companies and figures are illustrative.',
  },
  {
    slug: 'sales-commission-calculator',
    name: 'Sales Commission Calculator',
    kind: 'Interactive model',
    tagline: 'Comp plans reps can trust and finance can audit',
    year: '2026',
    summary:
      'A variable compensation calculator for a SaaS sales team: plans for account executives, SDRs, account managers, CSMs and managers turn every credited deal into a rep statement that can be traced line by line, with the commission accounting finance needs under ASC 340-40.',
    highlights: [
      'Quotas, tiered payout curves with accelerators and caps, splits and overlays, multi-year and prepay kickers, SPIFFs, ramp quotas and draws.',
      'Trust built in: holds until the customer pays, clawbacks on early cancellations, a dispute log with response deadlines, and a statement for every rep.',
      'Finance view: attainment, cost of sales, commission expense against cash paid, and the deferred commission asset amortized over the customer life. A what-if estimator and plan design scenarios price changes before they roll out.',
      'Links to the SaaS Operating Model (bookings in, commission expense out) and downloads a live, formula-driven Excel model that ties to the app to the dollar.',
    ],
    stack: ['React', 'TypeScript', 'Recharts', 'Excel (.xlsx)', 'Vercel'],
    image: '/projects/sales-commission-calculator.jpg',
    imageAlt: 'Sales Commission Calculator dashboard: variable comp earned, reps at quota, cost of sales, commission expense against cash, and attainment by rep.',
    liveUrl: 'https://saas-commission-calculator.vercel.app',
    liveLabel: 'Try the model',
    note: 'All companies, people and figures are illustrative.',
  },
  {
    slug: 'community-property-model',
    name: 'Community Property Portfolio Model',
    kind: 'Interactive model',
    tagline: 'Older buildings turned into community spaces',
    year: '2026',
    summary:
      'A portfolio model for a company that master-leases older commercial buildings in Western Canada and Ontario, renovates them, and earns from base tenants, co-working and one charity unit per building. It shows whether each building breaks even, what the company earns after tax, and how each building\u2019s independent charity is funded.',
    highlights: [
      'Per-building break-even rent, sensitivity tables and ROI (IRR, NPV, payback), with or without the lease renewal option.',
      'Consolidated company P&L with Canadian small business tax, loss carry-forwards and the 75% charitable donation limit.',
      'Each charity kept outside the consolidation, with its own P&L, grant pipeline and checks for private foundation risk.',
      'Regional rents, wages and grants for 12 cities, each with a source and as-of date, and a live, formula-driven Excel model that ties to the app to the dollar.',
    ],
    stack: ['React', 'TypeScript', 'Recharts', 'Excel (.xlsx)', 'Vercel'],
    image: '/projects/community-property-model.jpg',
    imageAlt: 'Community Property Portfolio Model dashboard: total investment, portfolio IRR, buildings at break-even, net income, and revenue and profit by year.',
    liveUrl: 'https://community-property-model.vercel.app',
    liveLabel: 'Try the model',
    note: 'All companies, buildings and figures are illustrative; regional data are estimates to verify.',
  },
  {
    slug: 'greenlight',
    name: 'greenlight.',
    kind: 'Planning app',
    tagline: 'R&D investment planning',
    year: '2026',
    summary:
      'A working demo of how R&D, project management, sales, manufacturing and leadership can plan from one shared project and ROI model, instead of five disconnected spreadsheets.',
    highlights: [
      'ROI calculator with multi-year cash flows, WACC and mid-year discounting, and live NPV, IRR and discounted payback.',
      'One shared model: sales plans set units and price, manufacturing’s itemised unit costs replace margin estimates, and proposed hires flow straight into ROI and the forecast.',
      'Quarterly planning with “Rank by comparing”: leaders pick between two projects at a time, and a binary insertion sort builds the full ranking from those choices.',
      'Excel export with live formulas, checked against an independent spreadsheet engine (all 676 formulas match the app).',
      'Eight role-based views (no logins), a P&L forecast, roadmap, capacity planning and an approval chain for new hires.',
    ],
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'ExcelJS', 'Vercel'],
    image: '/projects/greenlight.jpg',
    imageAlt: 'greenlight. portfolio summary: revenue, cost and NPV by product platform, and projects grouped by phase.',
    liveUrl: 'https://rd-portfolio-planner.vercel.app',
    liveLabel: 'Open the live demo',
    codeUrl: 'https://github.com/marc-christian-fuentes/rd-portfolio-planner',
    note: 'No sign-up needed: switch roles with “View as” at the top of the app. All companies, people and numbers are fictional.',
  },
];

export interface Role {
  title: string;
  dates: string;
  place: string;
}

export interface Job {
  company: string;
  roles: Role[];
}

export const experience: Job[] = [
  {
    company: 'Novarc Technologies Inc.',
    roles: [{ title: 'FP&A and Systems Analyst', dates: 'May 2026 – Present', place: 'Vancouver, British Columbia' }],
  },
  {
    company: 'Securonix',
    roles: [{ title: 'Financial Analyst', dates: 'Jan 2025 – May 2026', place: 'San Francisco Bay Area' }],
  },
  {
    company: 'Vendasta',
    roles: [
      { title: 'Financial Analyst II', dates: 'Aug 2021 – Dec 2024', place: 'Saskatoon, Saskatchewan' },
      { title: 'Sales Development Representative', dates: 'May 2021 – Aug 2021', place: 'Saskatoon, Saskatchewan' },
    ],
  },
  {
    company: 'Ensightful',
    roles: [{ title: 'Student Sales Outreach Ambassador', dates: 'Jun 2021 – Jul 2021', place: 'Vancouver, British Columbia' }],
  },
];

/** The “Tools” list in Education and credentials. */
export const skills = [
  'NetSuite',
  'Microsoft Excel',
  'Claude and Claude Code',
  'MCP (Model Context Protocol)',
  'Google Cloud Platform (GCP)',
  'Google Workspace',
  'Vercel',
];

export const certifications = ['CFA Program candidate', 'Bloomberg Market Concepts'];

export const education = [
  {
    school: 'University of Saskatchewan',
    degree: 'Bachelor of Commerce (BCom), Finance',
    dates: '2017 – 2021',
  },
];

/** The projects that are switched on, in order. */
export const visibleProjects = projects.filter((p) => showOnSite[p.slug] === true);
