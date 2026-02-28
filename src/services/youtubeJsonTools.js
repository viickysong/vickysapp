/**
 * Tool declarations and executor for YouTube channel JSON data.
 * Used when the user has loaded a JSON file of channel video metadata.
 */

export const JSON_TOOL_DECLARATIONS = [
  {
    name: 'compute_stats_json',
    description:
      'Compute mean, median, std (standard deviation), min, and max for a numeric field in the loaded YouTube channel JSON. ' +
      'Call when the user asks for statistics, average, or distribution of a numeric column (e.g. view_count, like_count, comment_count, duration). ' +
      'Use the exact field name as it appears in the data (e.g. viewCount, likeCount, commentCount).',
    parameters: {
      type: 'OBJECT',
      properties: {
        field: {
          type: 'STRING',
          description: 'Exact numeric field name: viewCount, likeCount, commentCount, or duration (duration may be ISO 8601 string; convert to seconds for stats).',
        },
      },
      required: ['field'],
    },
  },
  {
    name: 'plot_metric_vs_time',
    description:
      'Plot any numeric metric (views, likes, comments, etc.) vs time (release date) for the channel videos. ' +
      'Use when the user asks to plot, visualize, or graph a metric over time.',
    parameters: {
      type: 'OBJECT',
      properties: {
        metric: {
          type: 'STRING',
          description: 'Numeric field to plot on Y axis: viewCount, likeCount, commentCount, etc.',
        },
      },
      required: ['metric'],
    },
  },
  {
    name: 'play_video',
    description:
      'Open or play a YouTube video from the loaded channel data. The user can specify which video by: ' +
      'title (e.g. "play the asbestos video"), ordinal (e.g. "play the first video", "second video"), or "most viewed". ' +
      'Returns the video info so the UI can show a clickable card that opens the video on YouTube.',
    parameters: {
      type: 'OBJECT',
      properties: {
        specifier: {
          type: 'STRING',
          description: 'How to find the video: "first", "second", "third", "last", "most viewed", or a partial title match (e.g. "asbestos").',
        },
      },
      required: ['specifier'],
    },
  },
  {
    name: 'generateImage',
    description:
      'Generate an image based on a text prompt and an optional anchor/reference image the user dragged in. ' +
      'Use when the user asks to create, generate, or draw an image. Returns the generated image as base64 for display and download.',
    parameters: {
      type: 'OBJECT',
      properties: {
        prompt: {
          type: 'STRING',
          description: 'Detailed text description of the image to generate.',
        },
      },
      required: ['prompt'],
    },
  },
];

/**
 * Parse ISO 8601 duration (e.g. PT15M33S) to seconds.
 */
function parseDuration(s) {
  if (s == null || typeof s !== 'string') return null;
  const match = s.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return null;
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  const sec = parseInt(match[3] || '0', 10);
  return h * 3600 + m * 60 + sec;
}

function resolveField(videos, field) {
  if (!videos?.length) return field;
  const first = videos[0];
  const keys = Object.keys(first);
  if (keys.includes(field)) return field;
  const norm = (s) => s.toLowerCase().replace(/[\s_]/g, '');
  const target = norm(field);
  return keys.find((k) => norm(k) === target) || field;
}

function numericValues(videos, field) {
  if (!videos?.length) return [];
  const key = resolveField(videos, field);
  if (key === 'duration') {
    return videos.map((v) => parseDuration(v[key])).filter((n) => n != null && !isNaN(n));
  }
  return videos.map((v) => parseFloat(v[key])).filter((n) => !isNaN(n));
}

function median(sorted) {
  if (!sorted.length) return null;
  const s = [...sorted].sort((a, b) => a - b);
  return s.length % 2 === 0
    ? (s[s.length / 2 - 1] + s[s.length / 2]) / 2
    : s[Math.floor(s.length / 2)];
}

/**
 * Execute a JSON/YouTube tool. context = { videos, channelTitle }. For generateImage, the executor
 * should call the API and return { imageBase64, mimeType } or { error }.
 */
export function executeJsonTool(toolName, args, context, generateImageFn = null) {
  const { videos = [] } = context || {};
  const fmt = (n) => (n != null ? +Number(n).toFixed(4) : null);

  switch (toolName) {
    case 'compute_stats_json': {
      const field = resolveField(videos, args.field);
      const vals = numericValues(videos, field);
      if (!vals.length) {
        return { error: `No numeric values for field "${field}". Try viewCount, likeCount, commentCount, or duration.` };
      }
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sorted = [...vals].sort((a, b) => a - b);
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      return {
        field,
        count: vals.length,
        mean: fmt(mean),
        median: fmt(median(sorted)),
        std: fmt(Math.sqrt(variance)),
        min: fmt(Math.min(...vals)),
        max: fmt(Math.max(...vals)),
      };
    }

    case 'plot_metric_vs_time': {
      const metric = resolveField(videos, args.metric);
      const key = metric;
      const data = videos
        .map((v) => ({
          date: v.publishedAt ? new Date(v.publishedAt).toISOString().slice(0, 10) : '',
          value: key === 'duration' ? parseDuration(v[key]) : parseFloat(v[key]),
          title: v.title ? v.title.slice(0, 40) : '',
        }))
        .filter((d) => d.value != null && !isNaN(d.value))
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      if (!data.length) {
        return { error: `No plottable values for metric "${metric}".`, _chartType: 'metric_vs_time' };
      }
      return { _chartType: 'metric_vs_time', metric, data };
    }

    case 'play_video': {
      const spec = (args.specifier || '').toLowerCase().trim();
      let chosen = null;
      if (spec === 'first' || spec === '1') {
        chosen = videos[0];
      } else if (spec === 'second' || spec === '2') {
        chosen = videos[1];
      } else if (spec === 'third' || spec === '3') {
        chosen = videos[2];
      } else if (spec === 'last') {
        chosen = videos[videos.length - 1];
      } else if (spec.includes('most viewed') || spec === 'most viewed') {
        const sorted = [...videos].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
        chosen = sorted[0];
      } else if (spec) {
        chosen = videos.find((v) => (v.title || '').toLowerCase().includes(spec));
      }
      if (!chosen) {
        return { error: `No video found for "${args.specifier}". Try "first", "last", "most viewed", or part of a title.` };
      }
      return {
        _cardType: 'play_video',
        videoId: chosen.videoId,
        videoUrl: chosen.videoUrl || `https://www.youtube.com/watch?v=${chosen.videoId}`,
        title: chosen.title,
        thumbnailUrl: `https://img.youtube.com/vi/${chosen.videoId}/mqdefault.jpg`,
      };
    }

    case 'generateImage':
      if (typeof generateImageFn === 'function') {
        return generateImageFn(args.prompt, context.anchorImageData).then((r) => r);
      }
      return { error: 'Image generation is not configured.' };

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}
