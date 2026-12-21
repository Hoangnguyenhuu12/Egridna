'use strict';

// Egridna: the assistant without an AI key. It answers the common questions
// from a written list and understands a few plain commands: add a task,
// what is on today, and finish a task or check in a habit. Anything else
// gets a short "here is what I can do" and the way to turn on the full AI.
const { Op } = require('sequelize');
const { Task } = require('../../models');

const {
    knowledge,
    fold,
    wordPattern,
    isOffTopic,
    refusal,
    looksVietnamese,
} = require('./guardrails');

const VI = (language) => String(language || '').startsWith('vi');

// Commands: the words before the name, in folded form.
const ADD =
    /^(?:hay |giup (?:minh|toi|em) )?(?:them|tao|ghi|add|create|new)(?: (?:mot |1 )?(?:viec|cong viec|task|todo|to-do))?(?: la| moi)?\s*[:-]?\s+/;
const DONE =
    /^(?:minh |toi |em )?(?:da )?(?:xong|hoan thanh|lam xong|danh dau xong|done|finish(?:ed)?|complete(?:d)?|check(?:ed)? off)(?: (?:viec|task|thoi quen|habit))?\s*[:-]?\s+/;
const TODAY = /\b(hom nay|today|hnay|ngay hom nay)\b/;

// The written answers live in chatbotKnowledge.json (faqs).
const FAQ = knowledge.faqs.map((entry) => ({
    ...entry,
    // English plurals still count: "habits" finds "habit".
    patterns: entry.words.map((w) => wordPattern(w, { plural: true })),
}));

// Page actions, found by the words in chatbotKnowledge.json (actions).
const { actions: ACTIONS } = knowledge;
const POLITE =
    '(?:hay |giup (?:minh|toi|em) |cho (?:minh|toi|em) |please |can you |toi muon |minh muon |em muon )?';
const NAV = new RegExp(
    `^${POLITE}(?:mo|vao|di toi|di den|chuyen sang|chuyen toi|chuyen den|qua|open|go to|take me to|show me|show) (.+)$`
);
// Words that may come between "open" and the page's name.
const FILLER = /^(?:trang|muc|tab|phan|man hinh|the|my|page) /;
const CREATE = new RegExp(
    `^${POLITE}(?:mo |bat |open )?(?:(?:o|form|bang|cua so|khung|the) )?(?:tao|them|lap|new|create|add|make)(?: (?:mot|1|a|an|new))? (.+)$`
);
const THEME =
    /(?:che do|giao dien|nen|mode|theme) (toi|dem|dark|night|sang|light)(?![a-z])|(?<![a-z])(dark|light|night) (?:mode|theme)/;
const TRAILING =
    /(?:\s+(?:di|nhe|nha|voi|giup|duoc khong|please|page|trang))+$|[\s?!.]+$/g;

function strip(rest) {
    let out = rest.trim();
    let before;
    do {
        before = out;
        out = out.replace(TRAILING, '').trim();
    } while (out !== before);
    return out;
}

// Which entry of a { name: [words] } list the text is, word for word.
function exactly(text, lists) {
    return (
        Object.keys(lists).find((name) => lists[name].includes(text)) || null
    );
}

function pageAction(rest) {
    const text = strip(rest);
    // "mở phần thưởng" is the Rewards page, "mở trang thói quen" Habits.
    return (
        pageActionFor(text) ||
        (FILLER.test(text) ? pageActionFor(text.replace(FILLER, '')) : null)
    );
}

function pageActionFor(text) {
    const page = exactly(text, ACTIONS.pages);
    if (page) return { name: 'navigate', params: { page } };
    // "settings ai", "cài đặt giao diện", "settings → appearance"
    for (const word of ACTIONS.pages.settings) {
        if (!text.startsWith(`${word} `)) continue;
        const sectionText = strip(
            text
                .slice(word.length)
                .replace(/^[\s>→:-]*(?:phan |muc |tab )?/, '')
        );
        const section = exactly(sectionText, ACTIONS.settingsSections);
        if (section)
            return { name: 'navigate', params: { page: 'settings', section } };
    }
    return null;
}

const SECTION_NAMES = {
    general: ['Chung', 'General'],
    appearance: ['Giao diện', 'Appearance'],
    security: ['Bảo mật', 'Security'],
    notifications: ['Thông báo', 'Notifications'],
    ai: ['AI', 'AI'],
    features: ['Tính năng', 'Features'],
};

function label(group, name, vi) {
    const entry = ACTIONS[group][name];
    return entry ? (vi ? entry.vi : entry.en) : name;
}

function actionReply(action, vi) {
    if (action.name === 'navigate') {
        let page = label('pageLabels', action.params.page, vi);
        if (action.params.section) {
            const names = SECTION_NAMES[action.params.section];
            page += ` → ${vi ? names[0] : names[1]}`;
        }
        return vi ? `Mình mở trang ${page} cho bạn nhé.` : `Opening ${page}.`;
    }
    if (action.name === 'open_create') {
        const kind = label('createLabels', action.params.kind, vi);
        return vi
            ? `Mình mở ô tạo ${kind} mới cho bạn.`
            : `Opening the new ${kind} form.`;
    }
    return action.params.mode === 'dark'
        ? vi
            ? 'Đã chuyển sang giao diện tối 🌙'
            : 'Dark mode on 🌙'
        : vi
          ? 'Đã chuyển sang giao diện sáng ☀️'
          : 'Light mode on ☀️';
}

// A page action asked for in plain words, or null.
function findAction(folded) {
    const theme = folded.match(THEME);
    if (theme) {
        const word = theme[1] || theme[2];
        const mode = ACTIONS.themes.dark.includes(word) ? 'dark' : 'light';
        return { action: { name: 'set_theme', params: { mode } } };
    }
    const create = folded.match(CREATE);
    if (create) {
        const rest = strip(create[1]);
        for (const kind of Object.keys(ACTIONS.createKinds)) {
            for (const word of ACTIONS.createKinds[kind]) {
                const bare = [word, `${word} moi`, `new ${word}`].includes(
                    rest
                );
                const named = rest.startsWith(`${word} `);
                if (!bare && !named) continue;
                // "add task buy milk" adds it straight away (below).
                if (kind === 'task' && !bare) return null;
                return { action: { name: 'open_create', params: { kind } } };
            }
        }
    }
    const nav = folded.match(NAV);
    if (nav) {
        const action = pageAction(nav[1]);
        if (action) return { action };
    }
    return null;
}

const GREETING = /^(xin chao|chao|hello|hi|hey|alo|yo)\b/;
const HELP = /\b(giup|help|lam duoc gi|biet gi|what can you)\b/;

function capabilities(vi) {
    return vi
        ? 'Mình đang ở bản offline (chưa có API key) nên hiểu được:\n• "Thêm việc mua sữa"\n• "Hôm nay có gì?"\n• "Xong việc mua sữa"\n• Hỏi về xu, phần thưởng, thói quen, chuỗi ngày, lỡ bấm nhầm, sao lưu.\nMuốn nhờ việc khó hơn, hãy dán API key ở Cài đặt → AI để bật bản online.'
        : 'I am the offline assistant (no API key yet), so I understand:\n• "Add task buy milk"\n• "What do I have today?"\n• "Done buy milk"\n• Questions about coins, rewards, habits, streaks, undoing a mistake, backups.\nFor anything more, paste an API key in Settings → AI to turn on the online AI.';
}

function cleanName(text) {
    return text
        .trim()
        .replace(/^["'“”‘’]+|["'“”‘’.!?]+$/g, '')
        .trim();
}

async function addTask(byName, name, vi) {
    if (!name) {
        return vi
            ? 'Bạn muốn thêm việc gì? Ví dụ: "Thêm việc mua sữa".'
            : 'What should I add? For example: "Add task buy milk".';
    }
    await byName.get('create_task').handler({ name });
    return {
        reply: vi ? `Đã thêm việc “${name}”.` : `Added “${name}”.`,
        actions: [{ tool: 'create_task', ok: true }],
    };
}

async function today(byName, vi) {
    const result = await byName.get('get_today').handler({});
    const data = JSON.parse(result.content[0].text);
    const lines = [];
    if (data.tasks.length) {
        lines.push(vi ? 'Việc hôm nay:' : 'Tasks for today:');
        data.tasks.forEach((t) => lines.push(`• ${t.name}`));
    }
    if (data.overdue.length) {
        lines.push(vi ? 'Quá hạn:' : 'Overdue:');
        data.overdue.forEach((t) => lines.push(`• ${t.name}`));
    }
    if (data.habits.length) {
        lines.push(vi ? 'Thói quen:' : 'Habits:');
        data.habits.forEach((h) =>
            lines.push(`${h.done_today ? '✓' : '•'} ${h.name}`)
        );
    }
    if (!lines.length) {
        return vi
            ? 'Hôm nay chưa có việc hay thói quen nào. Nói "Thêm việc …" để thêm nhé.'
            : 'Nothing for today yet. Say "Add task …" to add one.';
    }
    return lines.join('\n');
}

async function finish(byName, userId, name, vi) {
    if (!name) {
        return vi
            ? 'Bạn xong việc nào? Ví dụ: "Xong việc mua sữa".'
            : 'Which one is done? For example: "Done buy milk".';
    }
    const like = { [Op.iLike]: `%${name.replace(/[%_\\]/g, '\\$&')}%` };
    const open = await Task.findAll({
        where: {
            user_id: userId,
            name: like,
            status: {
                [Op.notIn]: [
                    Task.STATUS.DONE,
                    Task.STATUS.ARCHIVED,
                    Task.STATUS.CANCELLED,
                ],
            },
        },
        attributes: ['uid', 'name', 'habit_mode'],
        limit: 6,
    });
    const exact = open.filter((t) => fold(t.name).trim() === fold(name).trim());
    const matches = exact.length ? exact : open;
    if (matches.length === 0) {
        return vi
            ? `Mình không tìm thấy việc hay thói quen nào tên “${name}”.`
            : `I could not find a task or habit called “${name}”.`;
    }
    if (matches.length > 1) {
        const list = matches.map((t) => `• ${t.name}`).join('\n');
        return vi
            ? `Có mấy cái giống tên, bạn nói rõ hơn nhé:\n${list}`
            : `A few match, which one?\n${list}`;
    }
    const item = matches[0];
    if (item.habit_mode) {
        try {
            await byName.get('log_habit_completion').handler({ uid: item.uid });
        } catch {
            return vi
                ? `“${item.name}” cần nhập số lượng, bạn điểm danh ở trang Habits nhé.`
                : `“${item.name}” needs an amount: check it in on the Habits page.`;
        }
        return {
            reply: vi
                ? `Đã điểm danh “${item.name}”.`
                : `Checked in “${item.name}”.`,
            actions: [{ tool: 'log_habit_completion', ok: true }],
        };
    }
    await byName.get('complete_task').handler({ uid: item.uid, id: item.uid });
    return {
        reply: vi ? `Xong “${item.name}”! 🎉` : `Done: “${item.name}”! 🎉`,
        actions: [{ tool: 'complete_task', ok: true }],
    };
}

function faqAnswer(folded, vi) {
    let best = null;
    let bestScore = 0;
    for (const entry of FAQ) {
        const score = entry.patterns.filter((re) => re.test(folded)).length;
        if (score > bestScore) {
            best = entry;
            bestScore = score;
        }
    }
    return best ? (vi ? best.vi : best.en) : null;
}

// Returns { reply, actions } for one message.
async function answer({ userId, user, byName, text }) {
    const vi = VI(user.language) || looksVietnamese(text);
    const original = String(text || '').trim();
    const folded = fold(original);
    const wrap = (result) =>
        typeof result === 'string'
            ? { reply: result, actions: [], action: null }
            : { actions: [], action: null, ...result };

    const found = findAction(folded);
    if (found) {
        return wrap({
            reply: actionReply(found.action, vi),
            action: found.action,
        });
    }

    const add = folded.match(ADD);
    if (add) {
        return wrap(
            await addTask(byName, cleanName(original.slice(add[0].length)), vi)
        );
    }
    const done = folded.match(DONE);
    if (done) {
        return wrap(
            await finish(
                byName,
                userId,
                cleanName(original.slice(done[0].length)),
                vi
            )
        );
    }
    if (TODAY.test(folded)) return wrap(await today(byName, vi));

    const faq = faqAnswer(folded, vi);
    if (faq) return wrap(faq);
    if (GREETING.test(folded)) {
        return wrap(
            (vi ? 'Chào bạn! ' : 'Hi! ') +
                capabilities(vi).replace(/^./, (c) => c)
        );
    }
    if (HELP.test(folded)) return wrap(capabilities(vi));
    if (isOffTopic(original)) return wrap(refusal('offTopic', vi, original));
    return wrap(
        (vi ? 'Câu này mình chưa hiểu. ' : 'I did not understand that one. ') +
            capabilities(vi)
    );
}

module.exports = { answer, fold };
