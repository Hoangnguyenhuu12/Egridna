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

// Tabs left out of Profile settings.
export const HIDDEN_SETTINGS_TABS = ['api-keys', 'mcp', 'oidc', 'caldav'];

// The visitor, signup, funnel and trend panels on the admin dashboard, and
// its Waitlist and Blog buttons. Users and Feedback stay.
export const HIDE_ADMIN_MARKETING = true;

// Share buttons, member lists and the "Shared" filter on projects, areas and
// goals: the app has one user. Public links to notes stay.
export const HIDE_SHARING: boolean = true;

// Template marketplace: needs a marketplace server this app does not have.
export const HIDE_MARKETPLACE: boolean = true;

// Apprise and webhooks under Settings > Notifications. In-app, push and email
// stay.
export const HIDE_ADVANCED_NOTIFICATIONS: boolean = true;

export const isHiddenPath = (pathname: string): boolean =>
    HIDDEN_PATHS.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`)
    );
