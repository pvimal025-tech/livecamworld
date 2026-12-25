import type { APIRoute } from 'astro';
import { SITE } from '../config';

/**
 * Crawlers whose stated purpose is collecting text for AI model training. They are separate from the bots that build
 * AI search and answers (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot), which follow the
 * general rule and are always allowed. Google-Extended and Applebot-Extended are not crawlers but permissions read by
 * Googlebot and Applebot. They are blocked only when SITE.allowAiTraining is false (owner set it to true on 2026-12-20).
 *
 * Nothing else is disallowed: pages that must stay out of search (/search/, unreviewed or failed listings, empty cities) carry
 * their own noindex tag, and crawlers have to be able to open them to see it.
 */
const TRAINING = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent', 'Bytespider'];

const training = SITE.allowAiTraining ? '' : `
# No collection of content for AI model training.
${TRAINING.map((b) => `User-agent: ${b}`).join('\n')}
Disallow: /
`;

export const GET: APIRoute = () => new Response(
`User-agent: *
Allow: /
${training}
Sitemap: ${SITE.url}/sitemap.xml
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
