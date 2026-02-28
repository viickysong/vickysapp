export default function PlayVideoCard({ videoId, videoUrl, title, thumbnailUrl }) {
  return (
    <div className="play-video-card">
      <a
        href={videoUrl || `https://www.youtube.com/watch?v=${videoId}`}
        target="_blank"
        rel="noreferrer"
        className="play-video-link"
      >
        {thumbnailUrl && (
          <img src={thumbnailUrl} alt="" className="play-video-thumb" />
        )}
        <span className="play-video-title">{title || 'Watch on YouTube'}</span>
      </a>
    </div>
  );
}
