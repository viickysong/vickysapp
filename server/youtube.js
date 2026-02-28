/**
 * Fetch YouTube channel video metadata via YouTube Data API v3.
 * Requires YOUTUBE_API_KEY or REACT_APP_YOUTUBE_API_KEY in env.
 */
async function fetchChannelVideos(channelUrl, maxVideos, apiKey) {
  if (!apiKey) throw new Error('YouTube API key required');
  const cap = Math.min(Math.max(Number(maxVideos) || 10, 1), 100);
  const base = 'https://www.googleapis.com/youtube/v3';

  let channelId;
  const handleMatch = channelUrl.match(/youtube\.com\/@([^/?]+)/);
  const channelMatch = channelUrl.match(/youtube\.com\/channel\/([^/?]+)/);

  if (channelMatch) {
    channelId = channelMatch[1];
  } else if (handleMatch) {
    const handle = handleMatch[1];
    // Try forHandle first (official handle lookup)
    const res = await fetch(
      `${base}/channels?part=id,snippet,contentDetails&forHandle=${encodeURIComponent(handle)}&key=${apiKey}`
    );
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || 'YouTube API error');
    if (data.items?.length) {
      channelId = data.items[0].id;
    } else {
      // Fallback: search for channel by @handle (works when forHandle returns empty)
      const searchRes = await fetch(
        `${base}/search?part=snippet&q=${encodeURIComponent('@' + handle)}&type=channel&maxResults=1&key=${apiKey}`
      );
      const searchData = await searchRes.json();
      if (searchData.error) throw new Error(searchData.error.message || 'YouTube API error');
      const channel = searchData.items?.[0];
      if (!channel?.snippet?.channelId) throw new Error(`Channel not found for handle: @${handle}. Try the channel ID URL instead.`);
      channelId = channel.snippet.channelId;
    }
  } else {
    throw new Error('Invalid channel URL. Use https://www.youtube.com/@handle or https://www.youtube.com/channel/ID');
  }

  const channelRes = await fetch(
    `${base}/channels?part=snippet,contentDetails&id=${channelId}&key=${apiKey}`
  );
  const channelData = await channelRes.json();
  const channel = channelData.items?.[0];
  if (!channel) throw new Error('Channel not found');
  const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) throw new Error('Uploads playlist not found');

  const channelTitle = channel.snippet?.title || '';

  const videoIds = [];
  let nextPageToken = '';
  while (videoIds.length < cap) {
    const listRes = await fetch(
      `${base}/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=${Math.min(50, cap - videoIds.length)}&pageToken=${nextPageToken}&key=${apiKey}`
    );
    const listData = await listRes.json();
    if (listData.error) throw new Error(listData.error.message || 'Playlist request failed');
    const items = listData.items || [];
    for (const item of items) {
      const id = item.snippet?.resourceId?.videoId;
      if (id) videoIds.push(id);
    }
    nextPageToken = listData.nextPageToken || '';
    if (!nextPageToken || videoIds.length >= cap) break;
  }

  const ids = videoIds.slice(0, cap);
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const vRes = await fetch(
      `${base}/videos?part=snippet,contentDetails,statistics&id=${batch.join(',')}&key=${apiKey}`
    );
    const vData = await vRes.json();
    const vItems = vData.items || [];
    for (const v of vItems) {
      const snippet = v.snippet || {};
      const stat = v.statistics || {};
      const content = v.contentDetails || {};
      videos.push({
        videoId: v.id,
        videoUrl: `https://www.youtube.com/watch?v=${v.id}`,
        title: snippet.title || '',
        description: snippet.description || '',
        publishedAt: snippet.publishedAt || null,
        duration: content.duration || null,
        viewCount: stat.viewCount != null ? Number(stat.viewCount) : null,
        likeCount: stat.likeCount != null ? Number(stat.likeCount) : null,
        commentCount: stat.commentCount != null ? Number(stat.commentCount) : null,
        transcript: null,
      });
    }
  }

  return { channelId, channelTitle, channelUrl, videos };
}

module.exports = { fetchChannelVideos };
