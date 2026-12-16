import { useState, useEffect } from 'react';
import { Eye, Save, RotateCcw, Globe2, Image, FileText, CheckCircle2 } from 'lucide-react';
import { getSiteContent, saveSiteContent, loadSiteContent, persistSiteContent, type SiteContent } from '../../shared/siteContent';

const sections = [
  { key: 'home', label: 'Homepage', description: 'Hero message, introduction and main call to action.', icon: Globe2 },
  { key: 'story', label: 'Our story', description: 'Restaurant story and brand message.', icon: FileText },
  { key: 'announcement', label: 'Announcement bar', description: 'A short notice shown to customers.', icon: Image },
  { key: 'menu', label: 'Menu page', description: 'The menu page heading and introduction.', icon: FileText },
  { key: 'locations', label: 'Locations page', description: 'The public outlet page heading.', icon: Globe2 },
] as const;

export function ContentStudioPage({ flash }: { flash: (message: string) => void }) {
  const [content, setContent] = useState<SiteContent>(() => getSiteContent());
  const [active, setActive] = useState<(typeof sections)[number]['key']>('home');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadSiteContent().then((c) => { if (!cancelled) setContent(c); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const update = (key: keyof SiteContent, value: string) => {
    setContent(current => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const save = async () => {
    const synced = await persistSiteContent(content);
    setSaved(true);
    flash(synced ? 'Website content saved and published to the backend.' : 'Website content saved in this browser (offline).');
  };

  const reset = () => {
    const defaults = getSiteContent(true);
    setContent(defaults);
    saveSiteContent(defaults);
    setSaved(true);
    flash('Website content restored to its original copy.');
  };

  return (
    <div className="page-content content-studio">
      <div className="studio-intro">
        <div>
          <span className="eyebrow">SUPER ADMIN · WEBSITE CONTROL</span>
          <h2>Website Content Studio</h2>
          <p>Update the words customers see on the public website without editing source code.</p>
        </div>
        <div className="studio-actions">
          <button className="outline-btn" onClick={reset}><RotateCcw size={15} /> Reset copy</button>
          <button className="primary-btn" onClick={save}><Save size={15} /> Save changes</button>
        </div>
      </div>

      <div className="studio-notice">
        <CheckCircle2 size={17} />
        <div><b>Front-end preview editor</b><span>Changes are saved in this browser only. Connect the planned Render API and Neon database before using this as a live multi-user CMS.</span></div>
      </div>

      <div className="studio-layout">
        <aside className="studio-sections">
          <span className="studio-label">WEBSITE SECTIONS</span>
          {sections.map(section => {
            const Icon = section.icon;
            return <button key={section.key} className={active === section.key ? 'studio-section active' : 'studio-section'} onClick={() => setActive(section.key)}>
              <Icon size={17} /><span><b>{section.label}</b><small>{section.description}</small></span>
            </button>;
          })}
          <div className="studio-coming"><b>More page controls</b><span>Menu, outlet details, contact information, FAQs, policies, gallery and SEO settings can be connected in the next CMS phase.</span></div>
        </aside>

        <section className="panel studio-editor">
          <div className="panel-heading"><div><h3>{sections.find(section => section.key === active)?.label} content</h3><p>Edit the text and preview the customer-facing copy.</p></div><span className="editor-status">{saved ? 'Saved' : 'Unsaved changes'}</span></div>

          {active === 'home' && <>
            <label className="studio-field"><span>Hero heading</span><input value={content.heroTitle} onChange={e => update('heroTitle', e.target.value)} /></label>
            <label className="studio-field"><span>Highlighted heading</span><input value={content.heroAccent} onChange={e => update('heroAccent', e.target.value)} /></label>
            <label className="studio-field"><span>Introduction</span><textarea rows={4} value={content.heroDescription} onChange={e => update('heroDescription', e.target.value)} /></label>
            <label className="studio-field"><span>Main button label</span><input value={content.heroCta} onChange={e => update('heroCta', e.target.value)} /></label>
          </>}

          {active === 'story' && <>
            <label className="studio-field"><span>Story heading</span><input value={content.storyTitle} onChange={e => update('storyTitle', e.target.value)} /></label>
            <label className="studio-field"><span>Story description</span><textarea rows={5} value={content.storyDescription} onChange={e => update('storyDescription', e.target.value)} /></label>
          </>}

          {active === 'announcement' && <>
            <label className="studio-field"><span>Announcement text</span><textarea rows={3} value={content.announcement} onChange={e => update('announcement', e.target.value)} /></label>
            <p className="field-hint">Leave this empty to hide the announcement on the customer website.</p>
          </>}
          {active === 'menu' && <>
            <label className="studio-field"><span>Menu page heading</span><input value={content.menuTitle} onChange={e => update('menuTitle', e.target.value)} /></label>
            <label className="studio-field"><span>Menu introduction</span><textarea rows={3} value={content.menuDescription} onChange={e => update('menuDescription', e.target.value)} /></label>
          </>}
          {active === 'locations' && <>
            <label className="studio-field"><span>Locations page heading</span><input value={content.locationsTitle} onChange={e => update('locationsTitle', e.target.value)} /></label>
          </>}

          <div className="studio-preview">
            <div className="studio-preview-top"><span><Eye size={15} /> CUSTOMER PREVIEW</span><span>Preview updates as you type</span></div>
            {active === 'home' && <><h2>{content.heroTitle} <em>{content.heroAccent}</em></h2><p>{content.heroDescription}</p><span className="primary-btn">{content.heroCta} <span>→</span></span></>}
            {active === 'story' && <><h2>{content.storyTitle}</h2><p>{content.storyDescription}</p></>}
            {active === 'announcement' && <p>{content.announcement || 'No announcement is currently displayed.'}</p>}
            {active === 'menu' && <><h2>{content.menuTitle}</h2><p>{content.menuDescription}</p></>}
            {active === 'locations' && <h2>{content.locationsTitle}</h2>}
          </div>
          <div className="studio-bottom"><span>Changes affect the customer website preview on this device.</span><button className="primary-btn" onClick={save}><Save size={15} /> Save content</button></div>
        </section>
      </div>
    </div>
  );
}
