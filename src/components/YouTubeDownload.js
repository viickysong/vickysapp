import { useState } from 'react';
import './YouTubeDownload.css';

const API = process.env.REACT_APP_API_URL || '';

export default function YouTubeDownload() {
  const [channelUrl, setChannelUrl] = useState('https://www.youtube.com/@veritasium');
  const [maxVideos, setMaxVideos] = useState(10);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleDownload = async () => {
    setError('');
    setResult(null);
    setLoading(true);
    setProgress(10);
    try {
      setProgress(30);
      const res = await fetch(`${API}/api/youtube/channel-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelUrl: channelUrl.trim(),
          maxVideos: Math.min(100, Math.max(1, Number(maxVideos) || 10)),
        }),
      });
      setProgress(80);
      const text = await res.text();
      if (text.trim().startsWith('<')) {
        throw new Error('Backend returned HTML instead of JSON. Is the server running? Run: npm run server');
      }
      const data = JSON.parse(text);
      if (!res.ok) throw new Error(data.error || res.statusText);
      setProgress(100);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Download failed');
      setResult(null);
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const handleDownloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube_channel_${result.channelId || 'data'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToPublic = async () => {
    if (!result || !result.channelUrl || !result.channelUrl.includes('veritasium')) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${API}/api/youtube/save-sample`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: result }),
      });
      const text = await res.text();
      if (text.trim().startsWith('<')) {
        throw new Error('Backend returned HTML. Is the server running?');
      }
      const data = JSON.parse(text);
      if (!res.ok) throw new Error(data.error || res.statusText);
      setError('');
      alert('Saved to public/veritasium_channel_data.json');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const isVeritasium = result?.channelUrl?.includes('veritasium');

  return (
    <div className="youtube-download">
      <div className="youtube-download-card">
        <h2>YouTube Channel Download</h2>
        <p className="youtube-download-desc">
          Enter a YouTube channel page URL to download video metadata (title, description, duration, views, likes, comments, video URL).
        </p>
        <div className="youtube-download-form">
          <label>
            Channel URL
            <input
              type="url"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              placeholder="https://www.youtube.com/@channel or https://www.youtube.com/channel/ID"
              disabled={loading}
            />
          </label>
          <label>
            Max videos (1–100)
            <input
              type="number"
              min={1}
              max={100}
              value={maxVideos}
              onChange={(e) => setMaxVideos(e.target.value)}
              disabled={loading}
            />
          </label>
          <button
            type="button"
            className="youtube-download-btn"
            onClick={handleDownload}
            disabled={loading}
          >
            {loading ? 'Downloading…' : 'Download Channel Data'}
          </button>
        </div>
        {loading && (
          <div className="youtube-progress-wrap">
            <div className="youtube-progress-bar" style={{ width: `${progress}%` }} />
          </div>
        )}
        {error && <p className="youtube-error">{error}</p>}
        {result && (
          <div className="youtube-result">
            <p className="youtube-result-meta">
              <strong>{result.channelTitle}</strong> — {result.videos?.length ?? 0} videos
            </p>
            <div className="youtube-result-actions">
              <button type="button" onClick={handleDownloadJson}>
                Download JSON file
              </button>
              {isVeritasium && (
                <button type="button" onClick={handleSaveToPublic} disabled={saving}>
                  {saving ? 'Saving…' : 'Save to public folder'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
