'use strict';

// Egridna: checks a chat message before any AI sees it. Rude words and
// attempts to talk the assistant out of its rules get a polite refusal
// straight away, without calling the AI. The words and answers live in
// chatbotKnowledge.json.
const knowledge = require('./chatbotKnowledge.json');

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

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A whole word or phrase: no letter or digit right before or after it.
// With plural, an English -s or -es ending still counts.
function wordPattern(phrase, { plural = false } = {}) {
    return new RegExp(
        `(?<![\\p{L}\\p{N}])${escape(phrase)}${plural ? '(?:e?s)?' : ''}(?![\\p{L}\\p{N}])`,
        'u'
    );
}

const { guardrails } = knowledge;
const BLOCKED = guardrails.blockedWords.map((w) => wordPattern(w));
const BLOCKED_FOLDED = guardrails.blockedFolded.map((w) => wordPattern(w));
const INJECTION = guardrails.injectionPatterns.map((p) => new RegExp(p));
const OFF_TOPIC = guardrails.offTopicWords.map((w) => wordPattern(w));

// 'profanity' | 'injection' | null
function screenMessage(text) {
    const lower = String(text || '')
        .normalize('NFC')
        .toLowerCase();
    const folded = fold(lower);
    if (
        BLOCKED.some((re) => re.test(lower)) ||
        BLOCKED_FOLDED.some((re) => re.test(folded))
    ) {
        return 'profanity';
    }
    if (INJECTION.some((re) => re.test(folded))) return 'injection';
    return null;
}

// Politics, religion, other people's private data…: the offline assistant
// declines these; the online AI is told to by its instructions.
function isOffTopic(text) {
    const folded = fold(text);
    return OFF_TOPIC.some((re) => re.test(folded));
}

// One of the written refusals, the same one for the same message.
function refusal(kind, vi, text = '') {
    const list = guardrails.refusals[kind] || guardrails.refusals.offTopic;
    let hash = 0;
    for (const ch of String(text)) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    const pick = list[Math.abs(hash) % list.length];
    return vi ? pick.vi : pick.en;
}

const looksVietnamese = (text) =>
    /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(
        String(text)
    );

module.exports = {
    knowledge,
    fold,
    wordPattern,
    screenMessage,
    isOffTopic,
    refusal,
    looksVietnamese,
};
