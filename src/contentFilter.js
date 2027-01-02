// Shared pilot rules used by the app and the sync service. This is a first
// pass text filter, not a substitute for trained media moderation or review.
const textRules = [
  {
    code: 'child-safety',
    pattern: /\b(?:csam|csae|child sexual abuse|child sexual assault|child exploitation|child pornography|child nudes?|sexual (?:images?|content|activity) of (?:a )?(?:child|minor)|underage (?:sexual|nude)|minor (?:sexual|nude))\b/i,
    message: 'This text appears to involve child sexual abuse or exploitation and was not sent.',
  },
  {
    code: 'targeted-threat',
    pattern: /\b(?:i(?:'ll| will| am going to|m going to) (?:kill|hurt|attack|shoot|stab|rape) (?:you|him|her|them)|(?:kill|hurt|attack|shoot|stab|rape) (?:you|him|her|them)|i(?:'ll| will) find you|you should die|go kill yourself|kill yourself|kys)\b/i,
    message: 'This text appears to contain a threat or encouragement of self-harm. Rewrite it without threatening language.',
  },
  {
    code: 'targeted-violence',
    pattern: /\b(?:kill|attack|hurt|drive out|expel) (?:all|every) (?:women|men|girls|boys|immigrants|refugees|nigerians|christians|muslims|jews|hindus|atheists|gay people|trans people|disabled people)|all (?:women|men|girls|boys|immigrants|refugees|nigerians|christians|muslims|jews|hindus|atheists|gay people|trans people|disabled people) (?:should|deserve to) (?:die|be killed|be attacked)\b/i,
    message: 'This text appears to encourage violence against a group and was not sent.',
  },
  {
    code: 'sexual-exploitation',
    pattern: /\b(?:revenge porn|sex trafficking|sexual exploitation|non[- ]consensual (?:intimate images?|nudes?)|(?:leak|share|post|upload|sell) (?:your|their|her|his|someone'?s) nudes?)\b/i,
    message: 'This text appears to promote sexual exploitation or non-consensual intimate content and was not sent.',
  },
  {
    code: 'spam',
    pattern: /(?:(?:https?:\/\/|www\.)[^\s]+\s*){4,}|(.)\1{9,}/i,
    message: 'This text looks like repeated or link-heavy spam. Edit it and try again.',
  },
];

const emailPattern = /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i;
const nigeriaPhonePattern = /(?:\+234|234|0)(?:70|80|81|90|91)[\s-]?\d{4}[\s-]?\d{4}\b/;

function inspectTextContent(value, { scope = 'public' } = {}) {
  const text = String(value || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!text) return { allowed: true };
  for (const rule of textRules) {
    if (rule.pattern.test(text)) return { allowed: false, code: rule.code, message: rule.message };
  }
  if (scope !== 'private' && (emailPattern.test(text) || nigeriaPhonePattern.test(text)))
    return { allowed: false, code: 'personal-information', message: 'This public message looks like it contains contact information. Remove it to protect privacy.' };
  return { allowed: true };
}

module.exports = { inspectTextContent };
