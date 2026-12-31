/**
 * One definition of "this visitor may be in Europe" for the consent bar, camera autoplay and the GTM loader.
 * Two browser signals, and either one is enough (it errs on the side of asking):
 *  1. the time zone is a European one;
 *  2. a preferred language names a European region (de-DE, en-GB, fr-BE...) or is a language spoken mainly in the
 *     EEA, the UK or Switzerland (German, Dutch, Polish, Italian, the Nordic languages and so on).
 * A static site cannot see the visitor's IP address; Google applies the IP-based region defaults for analytics
 * and ads storage itself (the `region` list in BaseLayout), so those never depend on these browser signals.
 */
export const CONSENT_REGIONS = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH'];
export const EU_TZ = String.raw`^Europe\/|^(Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Arctic\/Longyearbyen)$`;
// Language tags: a European region subtag, or a base language used mainly in Europe. Not en, es, fr or pt alone,
// which are spoken across the world.
export const EU_LANG = String.raw`[-_](${CONSENT_REGIONS.join('|')})$|^(de|nl|pl|it|sv|da|fi|nb|nn|no|is|cs|sk|hu|ro|bg|el|hr|sl|et|lv|lt|mt|ga|lb|rm)([-_]|$)`;

/** Browser-side test, also inlined (as source) into the GTM loader. */
export function inEurope(tz: string, langs: readonly string[]): boolean {
  return new RegExp(EU_TZ).test(tz) || langs.some((l) => new RegExp(EU_LANG, 'i').test(l));
}
