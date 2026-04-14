import axios from 'axios';

interface ParsedSocialData {
  title: string;
  content: string;
  images: string[];        // Proxy URLs for frontend display
  originalImages: string[]; // Original URLs for Vision API
  platform: 'instagram' | 'xiaohongshu';
  url: string;
}

// Note: In production, you should use a proper scraping service or API
// This is a simplified implementation for demonstration
export async function parseSocialUrl(url: string): Promise<ParsedSocialData> {
  try {
    // Detect platform
    if (url.includes('instagram.com')) {
      return await parseInstagram(url);
    } else if (url.includes('xiaohongshu.com') || url.includes('xhslink.com')) {
      return await parseXiaohongshu(url);
    } else {
      throw new Error('Unsupported platform');
    }
  } catch (error) {
    console.error('URL parsing error:', error);
    throw new Error('Failed to parse URL');
  }
}

async function parseInstagram(url: string): Promise<ParsedSocialData> {
  // For Instagram, you would typically use:
  // 1. Instagram Basic Display API (requires approval)
  // 2. Third-party services like RapidAPI Instagram scrapers
  // 3. Puppeteer/Playwright for web scraping (may be blocked)
  
  // This is a mock implementation
  return {
    title: 'Instagram Post Title',
    content: 'This is a sample Instagram post content that would be extracted from the actual post.',
    images: [
      'https://example.com/instagram-image-1.jpg',
      'https://example.com/instagram-image-2.jpg',
    ],
    originalImages: [
      'https://example.com/instagram-image-1.jpg',
      'https://example.com/instagram-image-2.jpg',
    ],
    platform: 'instagram',
    url,
  };
}

async function parseXiaohongshu(url: string): Promise<ParsedSocialData> {
  const TIKHUB_API_KEY = process.env.TIKHUB_API_KEY;

  if (!TIKHUB_API_KEY) {
    throw new Error('TikHub API key not configured');
  }

  try {
    console.log('TikHub API Key exists:', !!TIKHUB_API_KEY);
    console.log('Parsing URL:', url);
    const response = await axios.get('https://api.tikhub.io/api/v1/xiaohongshu/app/get_note_info', {
      params: { share_text: url },
      headers: { Authorization: `Bearer ${TIKHUB_API_KEY}` },
    });

    console.log('TikHub API response status:', response.status);
    console.log('TikHub API response data keys:', Object.keys(response.data));
    const outerData = response.data.data?.data?.[0];
    const noteData = outerData?.note_list?.[0];
    console.log('Outer data exists:', !!outerData);
    console.log('Note data exists:', !!noteData);

    if (noteData) {
      console.log('Note data keys:', Object.keys(noteData));
      console.log('Title:', noteData.title);
      console.log('Desc length:', noteData.desc?.length || 0);
      console.log('Images count:', noteData.images_list?.length || 0);
    }

    if (!noteData) {
      console.error('Response structure:', JSON.stringify(response.data, null, 2));
      throw new Error('No note data found in response');
    }

    // Extract images from images_list and convert to proxy URLs
    const images: string[] = [];
    const originalImages: string[] = [];
    if (noteData.images_list && Array.isArray(noteData.images_list)) {
      noteData.images_list.forEach((img: any) => {
        let imgUrl = img.original || img.url_multi_level?.high || img.url;
        if (imgUrl) {
          // Convert HEIF to JPEG format by modifying URL parameters
          const jpegUrl = imgUrl.replace(/format\/heif/g, 'format/jpeg').replace(/\/q\/\d+/g, '/q/90');
          // Use backend proxy to bypass hotlink protection
          const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(jpegUrl)}`;
          images.push(proxyUrl);
          originalImages.push(jpegUrl);
        }
      });
    }

    // For video notes, extract video thumbnail
    if (noteData.type === 'video' && noteData.video_info?.cover) {
      const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(noteData.video_info.cover)}`;
      images.push(proxyUrl);
      originalImages.push(noteData.video_info.cover);
    }

    return {
      title: noteData.title || '小红书笔记',
      content: noteData.desc || '',
      images,
      originalImages,
      platform: 'xiaohongshu',
      url,
    };
  } catch (error: any) {
    console.error('TikHub API error:', error.message);
    if (error.response) {
      console.error('API response status:', error.response.status);
      console.error('API response data:', error.response.data);
    }
    throw error;
  }
}

// Alternative: Use a third-party API service
export async function parseWithRapidAPI(url: string): Promise<ParsedSocialData> {
  const RAPID_API_KEY = process.env.RAPID_API_KEY;
  
  if (!RAPID_API_KEY) {
    throw new Error('RapidAPI key not configured');
  }
  
  try {
    const options = {
      method: 'GET',
      url: 'https://instagram-scraper-api2.p.rapidapi.com/v1/post_info',
      params: { url_or_shortcode: url },
      headers: {
        'X-RapidAPI-Key': RAPID_API_KEY,
        'X-RapidAPI-Host': 'instagram-scraper-api2.p.rapidapi.com',
      },
    };
    
    const response = await axios.request(options);
    const data = response.data;
    
    return {
      title: data.caption || 'Instagram Post',
      content: data.caption || '',
      images: data.display_resources?.map((img: any) => img.src) || [],
      originalImages: data.display_resources?.map((img: any) => img.src) || [],
      platform: 'instagram',
      url,
    };
  } catch (error) {
    console.error('RapidAPI error:', error);
    throw new Error('Failed to parse with RapidAPI');
  }
}
