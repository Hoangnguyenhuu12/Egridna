import { getApiPath } from '../config/paths';
import { getCsrfToken } from './csrfService';

// Egridna: coins earned from tasks and the rewards they buy.

export interface CoinWallet {
    balance: number;
    today: { earned: number; spent: number };
    // Today's goal: how many things are done, and the gift for reaching it.
    daily: { done: number; goal: number; gift: number; claimed: boolean };
    // Days in a row with something finished, for the whole app. A shield is
    // used up by a missed day instead of the streak.
    streak: {
        days: number;
        done_today: boolean;
        shields: number;
        saved_yesterday: boolean;
        shield_max: number;
        shield_cost: number;
        shield_every: number;
    };
    defaults: { low: number; medium: number; high: number };
    lifetime_earned: number;
    level: { level: number; current: number; needed: number };
    target: Reward | null;
}

export interface CoinTransaction {
    uid: string;
    amount: number;
    kind: string;
    label: string | null;
    task_uid: string | null;
    // A purchase recent enough to undo.
    refundable: boolean;
    // Egridna: a task finished or a habit checked in by mistake, which can
    // be taken back.
    undoable?: boolean;
    created_at: string;
}

export interface Reward {
    uid: string;
    name: string;
    description: string | null;
    cost: number;
    icon: string | null;
    is_target: boolean;
    archived: boolean;
}

export interface RewardInput {
    name?: string;
    description?: string | null;
    cost?: number;
    icon?: string | null;
    is_target?: boolean;
    archived?: boolean;
}

// Fired after anything that can change the balance, so the coin badge
// refreshes without every page knowing about it.
export const COINS_CHANGED_EVENT = 'egridna:coins-changed';

export function notifyCoinsChanged() {
    window.dispatchEvent(new CustomEvent(COINS_CHANGED_EVENT));
}

async function errorMessage(response: Response, fallback: string) {
    try {
        const data = await response.json();
        return data.error || data.message || fallback;
    } catch {
        return fallback;
    }
}

async function request<T>(path: string, method = 'GET', body?: unknown) {
    const headers: Record<string, string> = {};
    if (method !== 'GET') {
        headers['Content-Type'] = 'application/json';
        headers['x-csrf-token'] = await getCsrfToken();
    }
    const response = await fetch(getApiPath(path), {
        method,
        credentials: 'include',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
        throw new Error(
            await errorMessage(response, `Failed: ${method} ${path}`)
        );
    }
    return (await response.json()) as T;
}

export const fetchWallet = () => request<CoinWallet>('coins');

export async function openDailyGift(): Promise<{
    amount: number;
    balance: number;
}> {
    const result = await request<{ amount: number; balance: number }>(
        'coins/gift',
        'POST'
    );
    notifyCoinsChanged();
    return result;
}

export interface VisitResult {
    first_today: boolean;
    amount: number;
    day_coins: number;
    bonus: { days: number; coins: number } | null;
    run: number;
    next: { days: number; coins: number } | null;
    balance: number;
}

// Egridna: tells the server the app was opened. The first call of a day
// earns a coin (and a bonus on day 7, 14 and 30 in a row); later calls that
// day earn nothing.
export async function recordVisit(): Promise<VisitResult> {
    const result = await request<VisitResult>('coins/visit', 'POST');
    if (result.amount > 0) notifyCoinsChanged();
    return result;
}

export async function buyShield(): Promise<void> {
    await request('coins/shield', 'POST');
    notifyCoinsChanged();
}

export async function fetchCoinHistory(limit = 50): Promise<CoinTransaction[]> {
    const data = await request<{ transactions: CoinTransaction[] }>(
        `coins/history?limit=${limit}`
    );
    return data.transactions;
}

export async function fetchRewards(archived = false): Promise<Reward[]> {
    const data = await request<{ rewards: Reward[] }>(
        archived ? 'rewards?archived=true' : 'rewards'
    );
    return data.rewards;
}

export async function createReward(input: RewardInput): Promise<Reward> {
    const data = await request<{ reward: Reward }>('rewards', 'POST', input);
    return data.reward;
}

export async function updateReward(
    uid: string,
    input: RewardInput
): Promise<Reward> {
    const data = await request<{ reward: Reward }>(
        `rewards/${uid}`,
        'PATCH',
        input
    );
    return data.reward;
}

export const deleteReward = (uid: string) =>
    request<{ deleted?: boolean; archived?: boolean }>(
        `rewards/${uid}`,
        'DELETE'
    );

export async function redeemReward(
    uid: string
): Promise<{ reward: Reward; balance: number; transaction_uid: string }> {
    const result = await request<{
        reward: Reward;
        balance: number;
        transaction_uid: string;
    }>(`rewards/${uid}/redeem`, 'POST');
    notifyCoinsChanged();
    return result;
}

// Opens the task again (or removes the check-in), gives the coins back and
// drops the entry from the history.
export async function undoHistoryEntry(transactionUid: string): Promise<void> {
    await request(`coins/${transactionUid}/undo`, 'POST');
    notifyCoinsChanged();
}

export async function refundPurchase(transactionUid: string): Promise<void> {
    await request(`coins/${transactionUid}/refund`, 'POST');
    notifyCoinsChanged();
}
