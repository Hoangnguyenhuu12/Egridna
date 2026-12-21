'use strict';

// Egridna: the assistant without an AI key. It answers the common questions
// from a written list and understands a few plain commands: add a task,
// what is on today, and finish a task or check in a habit. Anything else
// gets a short "here is what I can do" and the way to turn on the full AI.
const { Op } = require('sequelize');
const { Task } = require('../../models');

// Lower case without Vietnamese marks, one character for one, so a match
// found here points at the same place in the original text.
function fold(text) {
    return [...String(text)]
        .map((ch) => {
            if (ch === 'đ' || ch === 'Đ') return 'd';
            const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return (base.length === 1 ? base : ch).toLowerCase();
        })
        .join('');
}

const VI = (language) => String(language || '').startsWith('vi');

// Commands: the words before the name, in folded form.
const ADD =
    /^(?:hay |giup (?:minh|toi|em) )?(?:them|tao|ghi|add|create|new)(?: (?:mot |1 )?(?:viec|cong viec|task|todo|to-do))?(?: la| moi)?\s*[:-]?\s+/;
const DONE =
    /^(?:minh |toi |em )?(?:da )?(?:xong|hoan thanh|lam xong|danh dau xong|done|finish(?:ed)?|complete(?:d)?|check(?:ed)? off)(?: (?:viec|task|thoi quen|habit))?\s*[:-]?\s+/;
const TODAY = /\b(hom nay|today|hnay|ngay hom nay)\b/;

// The written answers. Each has the folded words that point to it.
const FAQ = [
    {
        words: ['xu', 'coin', 'kiem', 'earn', 'diem'],
        vi: 'Mỗi việc làm xong cho 1–5 xu (việc quan trọng cho nhiều hơn), mỗi lần điểm danh thói quen cho xu, giữ chuỗi ngày có thưởng thêm. Xu dùng để đổi phần thưởng bạn tự đặt ở trang Rewards.',
        en: 'Each finished task earns 1–5 coins (more for important ones), each habit check-in earns coins, and keeping a streak adds a bonus. Spend coins on rewards you set yourself on the Rewards page.',
    },
    {
        words: ['phan thuong', 'reward', 'doi', 'mua', 'buy', 'redeem'],
        vi: 'Vào trang Rewards, thêm phần thưởng bạn thích (xem phim, ăn món ngon…) với giá bằng xu. Đủ xu thì bấm Mua. Mua nhầm thì bấm Undo trong 24 giờ để lấy lại xu.',
        en: 'Open Rewards and add treats you like (a film, a nice meal…) with a price in coins. Press Buy when you have enough. Bought one by mistake? Press Undo within 24 hours to get the coins back.',
    },
    {
        words: ['thoi quen', 'habit'],
        vi: 'Thói quen là việc làm đi làm lại (đánh răng, tập thể dục…). Thêm ở trang Habits, mỗi ngày bấm vào để điểm danh và nhận xu. Làm đều đặn sẽ có chuỗi ngày và thưởng thêm.',
        en: 'Habits are things you repeat (brushing teeth, exercise…). Add them on the Habits page and tap one each day to check in and earn coins. Keep it up for a streak bonus.',
    },
    {
        words: ['chuoi', 'streak', 'khien', 'shield', 'lua', 'fire'],
        vi: 'Chuỗi ngày tăng mỗi ngày bạn làm đủ mục tiêu. Khiên giữ chuỗi khi bạn lỡ một ngày: cứ 7 ngày được tặng một cái, hoặc mua ở trang Rewards.',
        en: 'Your streak grows each day you reach your goal. A shield keeps it when you miss a day: you get one free every 7 days, or buy one on the Rewards page.',
    },
    {
        words: [
            'nham',
            'lo tay',
            'hoan tac',
            'undo',
            'mistake',
            'xoa lich su',
            'bam nham',
        ],
        vi: 'Lỡ bấm xong nhầm? Vào trang Rewards, kéo xuống History, bấm thùng rác ở dòng đó: việc trở lại chưa xong và xu được trừ lại.',
        en: 'Marked something done by mistake? Open Rewards, scroll to History and press the bin on that line: it is open again and the coins go back.',
    },
    {
        words: ['du an', 'project', 'khu vuc', 'area', 'muc tieu', 'goal'],
        vi: 'Dự án gom các việc cho một chuyện lớn (ví dụ "Chuyến đi Trung Quốc"). Khu vực là mảng lớn của cuộc sống (Học, Sức khoẻ…) chứa nhiều dự án. Không bắt buộc dùng: việc lẻ vẫn ổn.',
        en: 'A project groups the tasks for one bigger thing (like a trip). An area is a part of your life (Study, Health…) that holds projects. Both are optional: single tasks are fine.',
    },
    {
        words: [
            'key',
            'api',
            'online',
            'gemini',
            'openai',
            'groq',
            'ai that',
            'ai day du',
            'full ai',
            'nang cap',
        ],
        vi: 'Để dùng AI đầy đủ: lấy một API key (ví dụ miễn phí ở aistudio.google.com → Get API key), rồi vào Cài đặt → AI, dán key và Lưu. Mình sẽ chuyển sang online và làm được mọi việc bạn nhờ.',
        en: 'To use the full AI: get an API key (for example free at aistudio.google.com → Get API key), then open Settings → AI, paste it and Save. I switch to online and can do whatever you ask.',
    },
    {
        words: ['sao luu', 'backup', 'xuat', 'export', 'du lieu', 'data'],
        vi: 'Vào Cài đặt → Your data → Backup & Restore để tải bản sao dữ liệu của bạn, hoặc nhập lại từ file.',
        en: 'Open Settings → Your data → Backup & Restore to download a copy of your data, or bring one back from a file.',
    },
    {
        words: [
            'ten dang nhap',
            'username',
            'mat khau',
            'password',
            'dang nhap',
            'login',
            'email',
        ],
        vi: 'Bạn đăng nhập bằng email hoặc tên đăng nhập. Đổi tên đăng nhập ở Cài đặt → General. Quên mật khẩu thì dùng "Forgot password?" ở trang đăng nhập (cần có email trong tài khoản).',
        en: 'Sign in with your email or your username. Change the username in Settings → General. Forgot the password? Use "Forgot password?" on the sign-in page (your account needs an email).',
    },
];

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
        const score = entry.words.filter((w) =>
            new RegExp(`\\b${w}`).test(folded)
        ).length;
        if (score > bestScore) {
            best = entry;
            bestScore = score;
        }
    }
    return best ? (vi ? best.vi : best.en) : null;
}

// Returns { reply, actions } for one message.
async function answer({ userId, user, byName, text }) {
    const vi =
        VI(user.language) ||
        /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text);
    const original = String(text || '').trim();
    const folded = fold(original);
    const wrap = (result) =>
        typeof result === 'string'
            ? { reply: result, actions: [] }
            : { actions: [], ...result };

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
    return wrap(
        (vi ? 'Câu này mình chưa hiểu. ' : 'I did not understand that one. ') +
            capabilities(vi)
    );
}

module.exports = { answer, fold };
