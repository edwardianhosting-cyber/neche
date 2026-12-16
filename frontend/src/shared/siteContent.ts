import { settingsApi, getToken } from '../lib/api';

export type SiteContent = {
  heroTitle: string;
  heroAccent: string;
  heroDescription: string;
  heroCta: string;
  storyTitle: string;
  storyDescription: string;
  announcement: string;
  menuTitle: string;
  menuDescription: string;
  locationsTitle: string;
};

const defaults: SiteContent = {
  heroTitle: 'Good food.',
  heroAccent: 'Great days.',
  heroDescription: 'Your cravings called. We answered with freshly made Nigerian favourites, generous portions and the kind of flavour that brings people together.',
  heroCta: 'Explore the menu',
  storyTitle: 'Not just a meal. A little moment of happiness.',
  storyDescription: 'At Neche’s Kitchen, we believe everyday meals deserve to feel special. That’s why we bring together familiar Nigerian flavours, fresh ingredients and thoughtful preparation in every order.',
  announcement: '',
  menuTitle: "What's cooking?",
  menuDescription: 'Made fresh, packed with flavour, and ready for your table.',
  locationsTitle: "Find your Neche's.",
};

export function getSiteContent(reset = false): SiteContent {
  return { ...defaults };
}

export function saveSiteContent(content: SiteContent) {
  window.dispatchEvent(new CustomEvent('neche-site-content-updated', { detail: content }));
}

/** Load from the live database; defaults are shown only while the API is unavailable. */
export async function loadSiteContent(): Promise<SiteContent> {
  try {
    const { content } = await settingsApi.getContent();
    const merged = { ...defaults, ...(content as Partial<SiteContent>) };
    return merged;
  } catch {
    return getSiteContent();
  }
}

/** Persist to the live database when signed in. */
export async function persistSiteContent(content: SiteContent): Promise<boolean> {
  try {
    if (!getToken()) return false;
    await settingsApi.updateContent(content as unknown as Record<string, string>);
    return true;
  } catch {
    return false;
  }
}
export { defaults as defaultSiteContent };
