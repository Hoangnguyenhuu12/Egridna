// Egridna: parts of tududi that are hidden for now, not deleted. The code and
// the data behind them stay; to bring one back, take it off these lists.

// Pages that send the visitor home instead of opening. A path matches itself
// and everything under it.
export const HIDDEN_PATHS = [
    '/blog',
    '/demo',
    '/subscription',
    '/people',
    '/person',
    '/everyone',
    '/groups',
    '/roadmap',
    '/admin/billing',
    '/admin/ai-usage',
    '/admin/waitlist',
    '/admin/groups',
    '/insights/productivity',
    '/insights/daily-brief',
];

// Sidebar sections left out of the sidebar, its collapsed rail and the
// sidebar settings. Their pages still open from a link.
export const HIDDEN_SIDEBAR_SECTIONS = ['people', 'tags'];

// Sections that start hidden; each person can show them in Settings > Sidebar.
// Every other section starts visible.
export const OFF_BY_DEFAULT_SECTIONS = ['views', 'insights', 'templates'];

export const isSectionVisible = (
    sections: object | null | undefined,
    key: string
): boolean =>
    (sections as Record<string, boolean | undefined> | null | undefined)?.[
        key
    ] ?? !OFF_BY_DEFAULT_SECTIONS.includes(key);

// Tabs left out of Profile settings.
export const HIDDEN_SETTINGS_TABS = ['api-keys', 'mcp', 'oidc', 'caldav'];

// The visitor, signup, funnel and trend panels on the admin dashboard, and
// its Waitlist and Blog buttons. Users and Feedback stay.
export const HIDE_ADMIN_MARKETING = true;

// Share buttons, member lists and the "Shared" filter on projects, areas and
// goals: the app has one user. Public links to notes stay.
export const HIDE_SHARING: boolean = true;

// "Assigned to" on tasks: there is nobody else to hand a task to.
export const HIDE_ASSIGNEE: boolean = true;

// Template marketplace: needs a marketplace server this app does not have.
export const HIDE_MARKETPLACE: boolean = true;

// Apprise and webhooks under Settings > Notifications. In-app, push and email
// stay.
export const HIDE_ADVANCED_NOTIFICATIONS: boolean = true;

export const isHiddenPath = (pathname: string): boolean =>
    HIDDEN_PATHS.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`)
    );
