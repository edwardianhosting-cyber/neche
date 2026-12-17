import { useCallback, useEffect, useState } from 'react';
import { Send, MessageSquareText, Megaphone, CalendarClock, RotateCcw } from 'lucide-react';
import { campaignsApi } from '../../lib/api';

type CampaignsProps = { flash: (msg: string) => void };

type Campaign = {
  id: string; name?: string; channel: string; audience: string; subject?: string; message: string;
  status: string; scheduled_at?: string | null; recipient_count?: number; sent_count?: number;
  failed_count?: number; attempts?: number; last_error?: string; created_at?: string; sent_at?: string | null;
};

const newIdempotencyKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `campaign-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const statusLabel = (c: Campaign) => {
  switch (c.status) {
    case 'draft': return 'Draft';
    case 'queued': return 'Queued — awaiting provider';
    case 'scheduled': return c.scheduled_at ? `Scheduled for ${new Date(c.scheduled_at).toLocaleString('en-NG')}` : 'Scheduled';
    case 'sending': return 'Sending via Bizklux…';
    case 'sent': return `Sent to ${Number(c.recipient_count) || 0} opted-in recipients`;
    case 'partial': return `Partially delivered — ${Number(c.sent_count) || 0} sent, ${Number(c.failed_count) || 0} failed`;
    case 'failed': return 'Failed — see error below';
    case 'cancelled': return 'Cancelled';
    default: return c.status;
  }
};

export function CampaignsPage({ flash }: CampaignsProps) {
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('WhatsApp');
  const [audience, setAudience] = useState('All customers');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<Campaign[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [retryingId, setRetryingId] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const rows = await campaignsApi.list();
      setHistory(rows as Campaign[]);
    } catch (err) {
      setHistory([]);
      setHistoryError(err instanceof Error ? err.message : 'Could not load campaign history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => { void loadHistory(); }, [loadHistory]);

  const previewMessage = message
    .replaceAll('{{first_name}}', 'Aisha')
    .replaceAll('{{name}}', 'Aisha Bello');

  const clearDraft = () => {
    setName(''); setSubject(''); setMessage(''); setScheduledFor('');
    setIdempotencyKey(newIdempotencyKey());
    flash('Draft cleared.');
  };

  const submit = async (schedule: boolean) => {
    if (!name.trim()) { flash('Give the campaign a name first.'); return; }
    if (!message.trim()) { flash('Write a message before sending.'); return; }
    if (channel === 'Email' && !subject.trim()) { flash('Email campaigns need a subject.'); return; }
    if (schedule) {
      if (!scheduledFor) { flash('Choose a date and time to schedule this campaign.'); return; }
      if (new Date(scheduledFor).getTime() <= Date.now()) { flash('Choose a future date and time to schedule.'); return; }
    }
    setSending(true);
    try {
      const res = await campaignsApi.create({
        name: name.trim(),
        channel,
        audience,
        subject: subject.trim(),
        message: message.trim(),
        idempotency_key: idempotencyKey,
        ...(schedule ? { scheduled_at: new Date(scheduledFor).toISOString() } : {}),
      });
      if (res.duplicate) {
        flash('This campaign was already submitted once — it was not sent again.');
      } else if (res.delivery === 'pending-provider-configuration') {
        flash(`Campaign saved as queued, not delivered. ${res.note || 'Bizklux credentials are not configured on the server yet.'}`);
      } else if (res.delivery === 'scheduled') {
        flash(`Campaign scheduled for ${new Date(scheduledFor).toLocaleString('en-NG')}. It will send to opted-in customers at that time.`);
      } else {
        flash('Campaign is sending via Bizklux. Its final status below updates from provider responses.');
      }
      setIdempotencyKey(newIdempotencyKey());
      await loadHistory();
    } catch (err) {
      flash('Could not queue campaign: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setSending(false);
    }
  };

  const retry = async (campaign: Campaign) => {
    setRetryingId(campaign.id);
    try {
      const res = await campaignsApi.retry(campaign.id);
      if (res.delivery === 'pending-provider-configuration') {
        flash(`Campaign re-queued, not delivered. ${res.note || 'Bizklux credentials are not configured yet.'}`);
      } else {
        flash('Campaign is being re-sent via Bizklux. Watch its status below.');
      }
      await loadHistory();
    } catch (err) {
      flash('Could not retry campaign: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setRetryingId('');
    }
  };

  const cancelCampaign = async (campaign: Campaign) => {
    setCancellingId(campaign.id);
    try {
      await campaignsApi.setStatus(campaign.id, 'cancelled');
      flash(`Campaign "${campaign.name || 'Untitled campaign'}" cancelled.`);
      await loadHistory();
    } catch (err) {
      flash('Could not cancel campaign: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="page-content campaign-composer-page">
      <div className="campaign-banner">
        <div className="campaign-symbol"><Megaphone size={24} /></div>
        <div>
          <span className="eyebrow">CUSTOMER MESSAGING</span>
          <h2>Send a message customers will remember.</h2>
          <p>Compose a campaign for opted-in customers. Statuses below reflect Bizklux provider responses — a campaign is only marked sent when the provider confirms it.</p>
        </div>
      </div>

      <section className="panel campaign-composer">
        <div className="panel-heading">
          <div><h3>Compose campaign</h3><p>One message for the selected audience and channel.</p></div>
          <span className="live-pill">Draft message</span>
        </div>
        <div className="campaign-fields">
          <label><span>Campaign name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Friday Jollof Promo" /></label>
          <label>
            <span>Communication channel</span>
            <select value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option>WhatsApp</option><option>SMS</option><option>Email</option>
            </select>
          </label>
          <label>
            <span>Audience</span>
            <select value={audience} onChange={(e) => setAudience(e.target.value)}>
              <option>All customers</option><option>Repeat customers</option><option>New customers</option><option>Inactive customers</option>
            </select>
          </label>
          {channel === 'Email' && (
            <label className="campaign-subject">
              <span>Email subject</span>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="A delicious update from Neche's Kitchen" />
            </label>
          )}
        </div>
        <label className="campaign-message-label">
          <span>Message editor</span>
          <textarea rows={7} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Hi {{first_name}}, we have something delicious waiting for you..." />
        </label>

        <div className="campaign-preview" aria-live="polite">
          <small>Message preview ({channel} to {audience}, sample recipient Aisha)</small>
          {channel === 'Email' && <b style={{ display: 'block', marginBottom: 6 }}>{subject.trim() || '(No subject yet)'}</b>}
          {previewMessage || 'Your message preview will appear here as you type. Use {{first_name}} to personalise it.'}
        </div>

        <div className="campaign-schedule-row">
          <div className="campaign-schedule-info">
            <span className="campaign-schedule-icon"><CalendarClock size={17} /></span>
            <div><b>Schedule for later</b><small>Leave blank to send now. Only customers opted in to this channel will receive the campaign.</small></div>
          </div>
          <label className="campaign-schedule-field">
            <span>Send date & time</span>
            <div className="campaign-schedule-input"><CalendarClock size={16} /><input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} /></div>
          </label>
        </div>

        <div className="campaign-compose-footer">
          <small>{message.length} characters · Sending the same draft twice is prevented automatically.</small>
          <div>
            <button type="button" className="outline-btn" onClick={clearDraft} disabled={sending}>Clear draft</button>
            <button type="button" className="outline-btn" onClick={() => void submit(true)} disabled={sending || !scheduledFor}>
              <CalendarClock size={15} /> Schedule campaign
            </button>
            <button type="button" className="primary-btn" onClick={() => void submit(false)} disabled={sending}>
              <Send size={15} /> {sending ? 'Sending…' : 'Send now'}
            </button>
          </div>
        </div>
      </section>

      <section className="panel table-panel" style={{ marginTop: 20 }}>
        <div className="panel-heading">
          <div><h3>Campaign history</h3><p>Previous campaigns and their provider-confirmed delivery status.</p></div>
          <button type="button" className="outline-btn" onClick={() => void loadHistory()} disabled={historyLoading}>Refresh</button>
        </div>
        {historyLoading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading campaign history…</p>}
        {!historyLoading && historyError && <p className="form-notice" style={{ margin: '0 20px 18px' }}>Could not load campaign history: {historyError}</p>}
        {!historyLoading && !historyError && history.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No campaigns yet. Sent and scheduled campaigns will appear here.</p>}
        {history.map((c) => (
          <div className="campaign-history-row" key={c.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <b>{c.name || 'Untitled campaign'}</b>
              <span className="loyalty-tag">{statusLabel(c)}</span>
            </div>
            <small>
              {c.channel} · {c.audience}
              {Number(c.recipient_count) > 0 && ` · ${Number(c.sent_count) || 0} sent / ${Number(c.failed_count) || 0} failed of ${Number(c.recipient_count) || 0}`}
              {Number(c.attempts) > 0 && ` · Attempts: ${Number(c.attempts)}`}
              {c.created_at && ` · Created ${new Date(c.created_at).toLocaleString('en-NG')}`}
            </small>
            <small>{c.message}</small>
            {!!c.last_error && <small className="campaign-error">Delivery error: {c.last_error}</small>}
            {['failed', 'partial'].includes(c.status) && (
              <div>
                <button type="button" className="outline-btn" onClick={() => void retry(c)} disabled={retryingId === c.id}>
                  <RotateCcw size={14} /> {retryingId === c.id ? 'Retrying…' : 'Retry campaign'}
                </button>
              </div>
            )}
            {['draft', 'queued', 'scheduled'].includes(c.status) && (
              <div>
                <button type="button" className="outline-btn danger-action" onClick={() => void cancelCampaign(c)} disabled={cancellingId === c.id}>
                  {cancellingId === c.id ? 'Cancelling…' : 'Cancel campaign'}
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="campaign-integration-note">
        <MessageSquareText size={18} />
        <span>
          <b>Messaging provider</b>
          <small>Campaigns are delivered through Bizklux. Live sending requires BIZKLUX_BASE_URL and BIZKLUX_API_KEY on the server; until then campaigns stay queued and are never shown as delivered.</small>
        </span>
      </div>
    </div>
  );
}
