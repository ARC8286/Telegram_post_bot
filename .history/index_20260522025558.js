// --- REQUIRED DEPENDENCIES ---
// npm install express node-telegram-bot-api sharp

const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// --- CONFIGURATION ---
const BOT_TOKEN = '8347287559:AAF9jU-Cw4ug5rSJP9CcObTVgUOlvHMnYqY';
const ADMIN_USER_ID = 1336186323;
const WEBSITE_URL = 'https://arc-xzone-webapp.vercel.app/';

const CHANNELS = {
    WEBSERIES: { id: '-1002931969246', title: 'Webseries', username: '@ArcXzone_SeriesHub' },
    ANIME: { id: '-1003033120966', title: 'Anime', username: '@ArcXzone_Animeverse' },
    MOVIES: { id: '-1003120000876', title: 'Movies', username: '@ArcXzone_MovieVault' },
    ARCXZONE: { id: '-1003645641842', title: 'ArcXzone', username: '@arcxzoneteam' }
};

// Define which channels each channel should follow (excluding itself)
const FOLLOW_CONFIG = {
    WEBSERIES: {
        channels: [
            { id: CHANNELS.ANIME.id, username: CHANNELS.ANIME.username, title: CHANNELS.ANIME.title },
            { id: CHANNELS.MOVIES.id, username: CHANNELS.MOVIES.username, title: CHANNELS.MOVIES.title }
        ]
    },
    ANIME: {
        channels: [
            { id: CHANNELS.WEBSERIES.id, username: CHANNELS.WEBSERIES.username, title: CHANNELS.WEBSERIES.title },
            { id: CHANNELS.MOVIES.id, username: CHANNELS.MOVIES.username, title: CHANNELS.MOVIES.title }
        ]
    },
    MOVIES: {
        channels: [
            { id: CHANNELS.WEBSERIES.id, username: CHANNELS.WEBSERIES.username, title: CHANNELS.WEBSERIES.title },
            { id: CHANNELS.ANIME.id, username: CHANNELS.ANIME.username, title: CHANNELS.ANIME.title }
        ]
    },
    ARCXZONE: {
        channels: [] // No follow buttons for main channel
    }
};

// Audio/Language options
const AUDIO_OPTIONS = {
    'ENGLISH': ['English', 'Original', '🇬🇧 English'],
    'HINDI': ['Hindi', 'हिंदी', '🇮🇳 Hindi'],
    'TAMIL': ['Tamil', 'தமிழ்', '🇮🇳 Tamil'],
    'TELUGU': ['Telugu', 'తెలుగు', '🇮🇳 Telugu'],
    'MALAYALAM': ['Malayalam', 'മലയാളം', '🇮🇳 Malayalam'],
    'KANNADA': ['Kannada', 'ಕನ್ನಡ', '🇮🇳 Kannada'],
    'BENGALI': ['Bengali', 'বাংলা', '🇮🇳 Bengali'],
    'MARATHI': ['Marathi', 'मराठी', '🇮🇳 Marathi'],
    'JAPANESE': ['Japanese', '日本語', '🇯🇵 Japanese'],
    'KOREAN': ['Korean', '한국어', '🇰🇷 Korean'],
    'SPANISH': ['Spanish', 'Español', '🇪🇸 Spanish'],
    'FRENCH': ['French', 'Français', '🇫🇷 French'],
    'GERMAN': ['German', 'Deutsch', '🇩🇪 German'],
    'ITALIAN': ['Italian', 'Italiano', '🇮🇹 Italian'],
    'PORTUGUESE': ['Portuguese', 'Português', '🇵🇹 Portuguese'],
    'RUSSIAN': ['Russian', 'Русский', '🇷🇺 Russian'],
    'CHINESE': ['Chinese', '中文', '🇨🇳 Chinese'],
    'THAI': ['Thai', 'ไทย', '🇹🇭 Thai'],
    'INDONESIAN': ['Indonesian', 'Bahasa Indonesia', '🇮🇩 Indonesian'],
    'VIETNAMESE': ['Vietnamese', 'Tiếng Việt', '🇻🇳 Vietnamese'],
    'ARABIC': ['Arabic', 'العربية', '🇸🇦 Arabic'],
    'TURKISH': ['Turkish', 'Türkçe', '🇹🇷 Turkish'],
    'POLISH': ['Polish', 'Polski', '🇵🇱 Polish'],
    'DUTCH': ['Dutch', 'Nederlands', '🇳🇱 Dutch'],
    'SWEDISH': ['Swedish', 'Svenska', '🇸🇪 Swedish'],
    'MULTI_AUDIO': ['Multi Audio', 'Multiple Languages', '🎵 Multi Audio'],
    'HINDI_ENG': ['Hindi & English', 'Dual Audio', '🇮🇳🇬🇧 Hindi & English'],
    'DOLBY': ['Dolby Audio', 'Dolby Atmos', '🎧 Dolby Audio'],
    'AAC': ['AAC', 'AAC 5.1', '🎵 AAC'],
    'FLAC': ['FLAC', 'Lossless', '🎵 FLAC']
};

// Quality presets
const QUALITY_PRESETS = [
    '480p',
    '720p',
    '1080p',
    '480p, 720p',
    '720p, 1080p',
    '480p, 720p, 1080p',
    '4K (2160p)',
    '1080p (4K HDR)',
];

// Genre options
const GENRE_OPTIONS = [
    'Action', 'Comedy', 'Drama', 'Thriller', 'Horror', 'Romance',
    'Sci-Fi', 'Fantasy', 'Adventure', 'Animation', 'Documentary',
    'Crime', 'Mystery', 'Biography', 'History', 'Sport', 'Musical',
    'Family', 'War', 'Western', 'Supernatural', 'Psychological', 
    'Political', 'Dystopian', 'Cyberpunk','Psychological Thriller',
    'School'
];

// Season/Episode format options
const SEASON_EPISODE_FORMATS = {
    'FORMAT_1': 'Season {season} • Episodes {episode}',
    'FORMAT_2': 'S{season} • E{episode}',
    'FORMAT_3': 'S{season} • Episodes {episode}',
    'FORMAT_4': 'Season {season} (Episodes {episode})',
    'FORMAT_5': '📺 Season {season} • 🎬 Episodes {episode}'
};

// --- POST DATABASE ---
// Store all posts with their details
const postsDatabase = [];
const POSTS_FILE = path.join(__dirname, 'posts_database.json');

// Load existing posts from file
function loadPostsDatabase() {
    try {
        if (fs.existsSync(POSTS_FILE)) {
            const data = fs.readFileSync(POSTS_FILE, 'utf8');
            const loaded = JSON.parse(data);
            postsDatabase.length = 0;
            postsDatabase.push(...loaded);
            console.log(`📚 Loaded ${postsDatabase.length} posts from database`);
        }
    } catch (error) {
        console.error('Error loading posts database:', error);
    }
}

// Save posts to file
function savePostsDatabase() {
    try {
        fs.writeFileSync(POSTS_FILE, JSON.stringify(postsDatabase, null, 2));
        console.log(`💾 Saved ${postsDatabase.length} posts to database`);
    } catch (error) {
        console.error('Error saving posts database:', error);
    }
}

// Add post to database
function addPostToDatabase(postData, channelType, messageId, postLink) {
    const post = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        title: postData.title,
        year: postData.year,
        type: channelType,
        channelName: CHANNELS[channelType]?.title || channelType,
        telegramLink: postData.telegramLink,
        postLink: postLink,
        audio: postData.audio && postData.audio.length > 0 && postData.audio[0] !== 'NOT_SPECIFIED' 
            ? postData.audio.map(a => AUDIO_OPTIONS[a]?.[0] || a).join(', ')
            : (postData.customAudio || 'Not specified'),
        quality: postData.quality && postData.quality.length > 0 
            ? postData.quality.join(', ') 
            : 'Not specified',
        genres: postData.genres && postData.genres.length > 0 
            ? postData.genres.join(', ') 
            : 'Not specified',
        season: postData.season || null,
        episode: postData.episode || null,
        seasonFormat: postData.seasonFormat || null
    };
    postsDatabase.push(post);
    savePostsDatabase();
    return post;
}

// Get posts for a specific date
function getPostsByDate(date) {
    return postsDatabase.filter(post => post.date === date);
}

// Get posts for last N days
function getPostsLastNDays(days) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoffDate = new Date(today);
    cutoffDate.setDate(today.getDate() - days);
    
    return postsDatabase.filter(post => {
        const postDate = new Date(post.date);
        postDate.setHours(0, 0, 0, 0);
        return postDate >= cutoffDate;
    }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// Generate report message
function generateReport(reportType, days = 7) {
    let posts = [];
    let title = '';
    
    if (reportType === 'today') {
        const today = new Date().toISOString().split('T')[0];
        posts = getPostsByDate(today);
        title = `📅 TODAY'S POSTS - ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    } else if (reportType === 'yesterday') {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        posts = getPostsByDate(yesterdayStr);
        title = `📅 YESTERDAY'S POSTS - ${yesterday.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    } else if (reportType === 'last7') {
        posts = getPostsLastNDays(7);
        title = `📊 LAST 7 DAYS REPORT (${new Date().toLocaleDateString('en-IN')})`;
    } else if (reportType === 'all') {
        posts = [...postsDatabase].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        title = `📚 COMPLETE POST HISTORY (Total: ${posts.length} posts)`;
    }
    
    if (posts.length === 0) {
        return {
            text: `⚠️ <b>${title}</b>\n\nNo posts found for this period.`,
            hasPosts: false
        };
    }
    
    // Group by date
    const groupedByDate = {};
    posts.forEach(post => {
        if (!groupedByDate[post.date]) {
            groupedByDate[post.date] = [];
        }
        groupedByDate[post.date].push(post);
    });
    
    let message = `📢 <b>${title}</b>\n\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    
    // Sort dates in descending order
    const sortedDates = Object.keys(groupedByDate).sort().reverse();
    
    for (const date of sortedDates) {
        const dateObj = new Date(date);
        const formattedDate = dateObj.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        message += `📆 <b>${formattedDate}</b>\n`;
        message += `┌─────────────────────────────────────\n`;
        
        const datePosts = groupedByDate[date];
        let serialNo = 1;
        
        for (const post of datePosts) {
            // Create the rap-style message like in the image
            message += `│\n`;
            message += `│ ${serialNo}. <b>${escapeHtml(post.title)}</b> (${post.year})\n`;
            message += `│    📍 <i>Posted in ${post.channelName}</i>\n`;
            message += `│    ⏰ Time: ${post.time}\n`;
            message += `│    🎧 Audio: ${escapeHtml(post.audio)}\n`;
            message += `│    🎞️ Quality: ${escapeHtml(post.quality)}\n`;
            
            if (post.season || post.episode) {
                if (post.season && post.episode) {
                    message += `│    📺 Season ${post.season} | Episodes ${post.episode}\n`;
                } else if (post.season) {
                    message += `│    📺 Season ${post.season}\n`;
                } else if (post.episode) {
                    message += `│    📺 Episodes ${post.episode}\n`;
                }
            }
            
            if (post.postLink) {
                message += `│    🔗 <a href="${post.postLink}">View Post</a>\n`;
            }
            message += `│\n`;
            serialNo++;
        }
        
        message += `└─────────────────────────────────────\n\n`;
    }
    
    message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `📊 <b>STATISTICS</b>\n`;
    message += `┌─────────────────────────────────────\n`;
    message += `│ Total Posts: ${posts.length}\n`;
    
    // Count by channel
    const channelCount = {};
    posts.forEach(post => {
        channelCount[post.channelName] = (channelCount[post.channelName] || 0) + 1;
    });
    
    for (const [channel, count] of Object.entries(channelCount)) {
        message += `│ • ${channel}: ${count} post(s)\n`;
    }
    
    message += `└─────────────────────────────────────\n`;
    message += `\n✨ <i>Report generated by ArcXzone Bot</i>`;
    
    return {
        text: message,
        hasPosts: true
    };
}

// Create temp directory
const tempDir = path.join(__dirname, 'temp_images');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

// Initialize Express
const app = express();
const port = process.env.PORT || 3001;

// Initialize Bot
const bot = new TelegramBot(BOT_TOKEN, {
    polling: true,
    request: { timeout: 30000 }
});

// Load existing posts on startup
loadPostsDatabase();

// --- STATE MANAGEMENT ---
const userStates = {};

const STEPS = {
    IDLE: 'IDLE',
    AWAITING_TYPE: 'AWAITING_TYPE',
    AWAITING_SECONDARY_TYPE: 'AWAITING_SECONDARY_TYPE',
    AWAITING_TITLE: 'AWAITING_TITLE',
    AWAITING_YEAR: 'AWAITING_YEAR',
    AWAITING_SEASON_FORMAT: 'AWAITING_SEASON_FORMAT',
    AWAITING_SEASON: 'AWAITING_SEASON',
    AWAITING_EPISODE: 'AWAITING_EPISODE',
    AWAITING_AUDIO: 'AWAITING_AUDIO',
    AWAITING_QUALITY: 'AWAITING_QUALITY',
    AWAITING_GENRES: 'AWAITING_GENRES',
    AWAITING_IMAGE: 'AWAITING_IMAGE',
    AWAITING_TELEGRAM_LINK: 'AWAITING_TELEGRAM_LINK',
};

// --- HELPERS ---
const isAdmin = (userId) => userId === ADMIN_USER_ID;

function escapeXml(unsafe) {
    if (!unsafe) return '';
    return unsafe.replace(/[<>&'"]/g, (c) => {
        if (c === '<') return '&lt;';
        if (c === '>') return '&gt;';
        if (c === '&') return '&amp;';
        if (c === "'") return '&apos;';
        if (c === '"') return '&quot;';
        return c;
    });
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const verifyChannelAccess = async (channelId) => {
    try {
        const chat = await bot.getChat(channelId);
        console.log(`✅ Verified access to: ${chat.title} (${channelId})`);
        return true;
    } catch (error) {
        console.error(`❌ Cannot access channel ${channelId}:`, error.message);
        return false;
    }
};

const downloadImage = async (fileId) => {
    const file = await bot.getFile(fileId);
    const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
    return new Promise((resolve, reject) => {
        const protocol = fileUrl.startsWith('https') ? https : http;
        protocol.get(fileUrl, (response) => {
            if (response.statusCode !== 200) {
                return reject(new Error(`Failed to download: ${response.statusCode}`));
            }
            const chunks = [];
            response.on('data', (chunk) => chunks.push(chunk));
            response.on('end', () => resolve(Buffer.concat(chunks)));
            response.on('error', reject);
        }).on('error', reject);
    });
};

const formatSeasonEpisode = (season, episode, format) => {
    if (!season && !episode) return '';
    if (season && episode) {
        let result = format.replace('{season}', season).replace('{episode}', episode);
        // Handle multiple seasons format
        if (season.includes(',')) {
            result = result.replace('Season', 'Seasons');
        }
        return result;
    } else if (season) {
        return season.includes(',') ? `Seasons ${season}` : `Season ${season}`;
    } else if (episode) {
        return `Episodes ${episode}`;
    }
    return '';
};

// Function to measure text width accurately using canvas-like calculation
const getTextWidth = (text, fontSize) => {
    // Average character width for Arial font is approximately 0.55 * fontSize
    // This gives a good approximation for centering
    let width = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char >= 'A' && char <= 'Z') width += fontSize * 0.65;
        else if (char >= 'a' && char <= 'z') width += fontSize * 0.55;
        else if (char >= '0' && char <= '9') width += fontSize * 0.55;
        else if (char === 'W' || char === 'M') width += fontSize * 0.8;
        else if (char === 'I' || char === 'l' || char === 'i') width += fontSize * 0.35;
        else if (char === ' ') width += fontSize * 0.3;
        else width += fontSize * 0.55;
    }
    return width;
};

// Center text with proper alignment and dark shade overlay at bottom
const addTextToImage = async (imageBuffer, title, year, season = null, episode = null, seasonFormat = null) => {
    try {
        const metadata = await sharp(imageBuffer).metadata();
        const imageWidth = metadata.width;
        const imageHeight = metadata.height;

        // Build the season/episode text
        let seasonEpisodeText = '';
        if (season && episode && seasonFormat) {
            seasonEpisodeText = formatSeasonEpisode(season, episode, seasonFormat);
        } else if (season && episode) {
            seasonEpisodeText = `S${season} • E${episode}`;
        } else if (season) {
            seasonEpisodeText = season.includes(',') ? `Seasons ${season}` : `Season ${season}`;
        } else if (episode) {
            seasonEpisodeText = `Episodes ${episode}`;
        }

        // Title with year
        const titleText = `${title} (${year})`;
        
        // Responsive bar height - proportional to image height (15-20% of height, capped between 100-220px)
        const barHeight = Math.min(220, Math.max(100, Math.floor(imageHeight * 0.18)));
        const padding = Math.max(20, Math.floor(imageWidth / 30));
        
        // Calculate font sizes based on image width
        const calculateFontSize = (text, maxWidth, baseSize) => {
            let fontSize = baseSize;
            const textWidth = getTextWidth(text, fontSize);
            if (textWidth > maxWidth) {
                fontSize = Math.floor(fontSize * (maxWidth / textWidth));
            }
            return Math.min(baseSize, Math.max(18, fontSize));
        };
        
        const maxTextWidth = imageWidth - (padding * 2);
        
        // Title font size (larger)
        let titleFontSize = Math.min(52, Math.max(28, Math.floor(imageWidth / 22)));
        titleFontSize = calculateFontSize(titleText, maxTextWidth, titleFontSize);
        
        // Season/Episode font size (smaller, 70-80% of title size)
        let seasonFontSize = Math.floor(titleFontSize * 0.75);
        seasonFontSize = Math.min(38, Math.max(18, seasonFontSize));
        
        // Calculate exact centered X positions
        const titleWidth = getTextWidth(titleText, titleFontSize);
        const titleCenterX = (imageWidth - titleWidth) / 2;
        
        let seasonCenterX = null;
        let seasonWidth = 0;
        if (seasonEpisodeText) {
            seasonWidth = getTextWidth(seasonEpisodeText, seasonFontSize);
            seasonCenterX = (imageWidth - seasonWidth) / 2;
        }
        
        // Calculate Y positions for centered text in the bar
        if (seasonEpisodeText) {
            // Two lines: title above, season/episode below
            const totalTextHeight = titleFontSize + seasonFontSize + 15;
            const startY = imageHeight - barHeight + ((barHeight - totalTextHeight) / 2);
            const titleY = startY + titleFontSize;
            const seasonY = startY + titleFontSize + 15 + seasonFontSize;
            
            // Build SVG with dark gradient overlay at bottom
            let svgText = `<svg width="${imageWidth}" height="${imageHeight}">`;
            
            // Dark gradient overlay at bottom of image
            svgText += `<defs>`;
            svgText += `<linearGradient id="bottomGrad" x1="0%" y1="0%" x2="0%" y2="100%">`;
            svgText += `<stop offset="0%" style="stop-color:#000000;stop-opacity:0.75" />`;
            svgText += `<stop offset="40%" style="stop-color:#000000;stop-opacity:0.85" />`;
            svgText += `<stop offset="100%" style="stop-color:#000000;stop-opacity:0.95" />`;
            svgText += `</linearGradient>`;
            
            // Add text shadow filter for better readability
            svgText += `<filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">`;
            svgText += `<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.8"/>`;
            svgText += `</filter>`;
            svgText += `</defs>`;
            
            // Bottom dark overlay rectangle
            svgText += `<rect x="0" y="${imageHeight - barHeight}" width="${imageWidth}" height="${barHeight}" fill="url(#bottomGrad)"/>`;
            
            // Add a subtle border line at the top of the overlay
            svgText += `<line x1="0" y1="${imageHeight - barHeight}" x2="${imageWidth}" y2="${imageHeight - barHeight}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>`;
            
            // Title text (centered)
            svgText += `<text x="${titleCenterX}" y="${titleY}" font-family="'Arial Black', 'Helvetica', sans-serif" font-size="${titleFontSize}" fill="#FFFFFF" font-weight="900" filter="url(#textShadow)">`;
            svgText += `${escapeXml(titleText)}`;
            svgText += `</text>`;
            
            // Season/Episode text (centered)
            svgText += `<text x="${seasonCenterX}" y="${seasonY}" font-family="'Arial', 'Helvetica', sans-serif" font-size="${seasonFontSize}" fill="#E0E0E0" font-weight="600" filter="url(#textShadow)">`;
            svgText += `${escapeXml(seasonEpisodeText)}`;
            svgText += `</text>`;
            
            svgText += `</svg>`;
            
            const svgBuffer = Buffer.from(svgText);
            
            // Composite the SVG overlay onto the image
            return await sharp(imageBuffer)
                .composite([{ input: svgBuffer, blend: 'over' }])
                .jpeg({ quality: 92 })
                .toBuffer();
        } else {
            // Single line: title only, centered vertically
            const titleY = imageHeight - barHeight + (barHeight / 2) + (titleFontSize / 3);
            
            // Build SVG with dark gradient overlay at bottom
            let svgText = `<svg width="${imageWidth}" height="${imageHeight}">`;
            
            // Dark gradient overlay at bottom of image
            svgText += `<defs>`;
            svgText += `<linearGradient id="bottomGrad" x1="0%" y1="0%" x2="0%" y2="100%">`;
            svgText += `<stop offset="0%" style="stop-color:#000000;stop-opacity:0.75" />`;
            svgText += `<stop offset="40%" style="stop-color:#000000;stop-opacity:0.85" />`;
            svgText += `<stop offset="100%" style="stop-color:#000000;stop-opacity:0.95" />`;
            svgText += `</linearGradient>`;
            
            // Add text shadow filter for better readability
            svgText += `<filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">`;
            svgText += `<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.8"/>`;
            svgText += `</filter>`;
            svgText += `</defs>`;
            
            // Bottom dark overlay rectangle
            svgText += `<rect x="0" y="${imageHeight - barHeight}" width="${imageWidth}" height="${barHeight}" fill="url(#bottomGrad)"/>`;
            
            // Add a subtle border line at the top of the overlay
            svgText += `<line x1="0" y1="${imageHeight - barHeight}" x2="${imageWidth}" y2="${imageHeight - barHeight}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>`;
            
            // Title text (centered)
            svgText += `<text x="${titleCenterX}" y="${titleY}" font-family="'Arial Black', 'Helvetica', sans-serif" font-size="${titleFontSize}" fill="#FFFFFF" font-weight="900" filter="url(#textShadow)">`;
            svgText += `${escapeXml(titleText)}`;
            svgText += `</text>`;
            
            svgText += `</svg>`;
            
            const svgBuffer = Buffer.from(svgText);
            
            // Composite the SVG overlay onto the image
            return await sharp(imageBuffer)
                .composite([{ input: svgBuffer, blend: 'over' }])
                .jpeg({ quality: 92 })
                .toBuffer();
        }
            
    } catch (error) {
        console.error('Error adding text to image:', error);
        return imageBuffer;
    }
};

const saveTempImage = async (imageBuffer) => {
    const filepath = path.join(tempDir, `temp_${Date.now()}.jpg`);
    await fs.promises.writeFile(filepath, imageBuffer);
    return filepath;
};

const cleanupTempFile = async (filepath) => {
    try {
        if (filepath && fs.existsSync(filepath)) await fs.promises.unlink(filepath);
    } catch (e) { console.error('Cleanup error:', e); }
};

// --- BUILD CAPTION (NO SEASON/EPISODE IN CAPTION) ---
const buildPostCaption = (data, channelType) => {
    // Title line - year only, no season/episode in caption
    const titleLine = `🎬 <b>${escapeHtml(data.title)}</b>  (${escapeHtml(data.year)})\n`;

    // Audio line - support multiple selections
    let audioLine = '';
    if (data.audio && data.audio.length > 0 && data.audio[0] !== 'NOT_SPECIFIED') {
        const audioNames = data.audio.map(audioKey => {
            const audioDetails = AUDIO_OPTIONS[audioKey];
            return audioDetails ? audioDetails[0] : audioKey;
        });
        audioLine = `⇒ <b>Audio:</b> <i>${escapeHtml(audioNames.join(', '))}</i>\n`;
    } else if (data.customAudio) {
        audioLine = `⇒ <b>Audio:</b> <i>${escapeHtml(data.customAudio)}</i>\n`;
    }

    // Quality line - support multiple selections
    let qualityLine = '';
    if (data.quality && data.quality.length > 0) {
        qualityLine = `⇒ <b>Quality:</b> <i>${escapeHtml(data.quality.join(', '))}</i>\n`;
    }

    // Genres line - support multiple selections
    let genresLine = '';
    if (data.genres && data.genres.length > 0) {
        genresLine = `⇒ <b>Genres:</b> <i>${escapeHtml(data.genres.join(', '))}</i>\n`;
    }

    return (
        titleLine +
        `${audioLine}${qualityLine}${genresLine}` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📥 <b>Download Now!</b>`
    ).trim();
};

// Get follow buttons for a specific channel
const getFollowButtons = (channelType) => {
    const config = FOLLOW_CONFIG[channelType];
    if (!config || !config.channels || config.channels.length === 0) {
        return [];
    }

    const buttons = [];
    for (const channel of config.channels) {
        buttons.push({
            text: `🔔 Follow ${channel.title}`,
            url: `https://t.me/${channel.username.replace('@', '')}`
        });
    }
    return buttons;
};

// --- SEND POST ---
const sendFinalPost = async (data, type, chatId, isSecondary = false) => {
    const targetChannel = CHANNELS[type];
    if (!targetChannel) throw new Error(`Channel ${type} not found`);

    const hasAccess = await verifyChannelAccess(targetChannel.id);
    if (!hasAccess) {
        throw new Error(
            `Bot cannot access channel ${targetChannel.title} (${targetChannel.id}).\n` +
            `1. Add bot as admin\n2. Verify channel ID\n3. Grant post permission`
        );
    }

    const caption = buildPostCaption(data, type);

    // Build inline keyboard
    const inlineKeyboard = [];

    // First row: Download and Website buttons side by side
    const firstRow = [
        { text: '📥 Download', url: data.telegramLink },
        { text: '🌐 Website', url: WEBSITE_URL }
    ];
    inlineKeyboard.push(firstRow);

    // Second row: Follow buttons (if any)
    const followButtons = getFollowButtons(type);
    if (followButtons.length > 0) {
        inlineKeyboard.push(followButtons);
    }

    let tempFilePath = null;
    try {
        const imageToSend = data.processedImage || data.imageBuffer;
        tempFilePath = await saveTempImage(imageToSend);

        const result = await bot.sendPhoto(targetChannel.id.toString(), tempFilePath, {
            caption,
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: inlineKeyboard }
        });

        // Create post link
        const postLink = `https://t.me/${targetChannel.username.replace('@', '')}/${result.message_id}`;
        
        // Add to database
        addPostToDatabase(data, type, result.message_id, postLink);

        if (!isSecondary) {
            let audioMsg = '';
            if (data.audio && data.audio.length > 0 && data.audio[0] !== 'NOT_SPECIFIED') {
                const audioNames = data.audio.map(audioKey => {
                    const audioDetails = AUDIO_OPTIONS[audioKey];
                    return audioDetails ? audioDetails[0] : audioKey;
                });
                audioMsg = audioNames.join(', ');
            } else if (data.customAudio) {
                audioMsg = data.customAudio;
            } else {
                audioMsg = 'Not specified';
            }

            const qualityMsg = data.quality && data.quality.length > 0
                ? data.quality.join(', ')
                : 'Not specified';

            let extraInfo = '';
            if (data.season && data.episode) {
                extraInfo = `\n📺 Season ${data.season} | Episodes ${data.episode} (on image only)`;
            } else if (data.season) {
                extraInfo = `\n📺 Season ${data.season} (on image only)`;
            } else if (data.episode) {
                extraInfo = `\n📺 Episodes ${data.episode} (on image only)`;
            }

            await bot.sendMessage(chatId,
                `✅ <b>POST SENT SUCCESSFULLY!</b>\n\n` +
                `📌 Title: ${escapeHtml(data.title)}\n` +
                `📅 Year: ${data.year}${extraInfo}\n` +
                `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                `🎭 Genres: ${data.genres && data.genres.length ? escapeHtml(data.genres.join(', ')) : 'Not specified'}\n` +
                `📢 Channel: ${targetChannel.title}\n` +
                `🔘 Buttons: Download + Website (side by side)${followButtons.length > 0 ? ' + Follow buttons' : ''}\n` +
                `📊 Message ID: ${result.message_id}\n` +
                `🔗 Post Link: ${postLink}`,
                { parse_mode: 'HTML' }
            );
        }

        return { result, postLink };
    } catch (error) {
        console.error('Error sending post:', error);
        if (!isSecondary) {
            let errorMessage = `❌ <b>Error sending post!</b>\n\n`;
            if (error.response && error.response.body) {
                const { error_code, description } = error.response.body;
                if (error_code === 400 && description.includes('chat not found')) {
                    errorMessage += `🔴 <b>Chat Not Found</b>\nChannel ID: ${targetChannel.id}\nMake sure bot is admin.`;
                } else if (error_code === 403) {
                    errorMessage += `🔴 <b>Permission Denied</b>\nMake bot an admin with post permissions.`;
                } else {
                    errorMessage += `🔴 ${description || error.message}`;
                }
            } else {
                errorMessage += `🔴 ${error.message}`;
            }
            await bot.sendMessage(chatId, errorMessage, { parse_mode: 'HTML' });
        }
        throw error;
    } finally {
        if (tempFilePath) await cleanupTempFile(tempFilePath);
    }
};

// --- KEYBOARD BUILDERS ---

// Season/Episode format selection
const showSeasonFormatSelection = async (chatId, messageId = null) => {
    const keyboardRows = [
        [
            { text: 'Season 3 | Episodes 70', callback_data: 'format_Season {season} | Episodes {episode}' },
            { text: 'S3 E70', callback_data: 'format_S{season} E{episode}' }
        ],
        [
            { text: 'S3 • Episodes 70', callback_data: 'format_S{season} • Episodes {episode}' },
            { text: 'Season 3 (Episodes 70)', callback_data: 'format_Season {season} (Episodes {episode})' }
        ],
        [
            { text: '📺 Season 3 | 🎬 Episodes 70', callback_data: 'format_📺 Season {season} | 🎬 Episodes {episode}' },
            { text: '✏️ Custom Format', callback_data: 'format_custom' }
        ],
        [
            { text: '⏭️ Skip Season/Episode', callback_data: 'format_skip' }
        ]
    ];

    const message = `📺 <b>Select Season/Episode Display Format</b>\n\nChoose how you want season and episode to appear on the IMAGE (not in caption):\n\nExample: Season 3, Episodes 70`;
    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

// Channel selection for dual posting
const showChannelSelection = async (chatId, selectedChannels = [], messageId = null) => {
    const channelOptions = [
        { text: `${selectedChannels.includes('ARCXZONE') ? '✅' : ''} ArcXzone (Main)`, callback_data: 'channel_ARCXZONE' },
        { text: `${selectedChannels.includes('WEBSERIES') ? '✅' : ''} Webseries`, callback_data: 'channel_WEBSERIES' },
        { text: `${selectedChannels.includes('ANIME') ? '✅' : ''} Anime`, callback_data: 'channel_ANIME' },
        { text: `${selectedChannels.includes('MOVIES') ? '✅' : ''} Movies`, callback_data: 'channel_MOVIES' }
    ];

    const keyboardRows = [];
    for (let i = 0; i < channelOptions.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, channelOptions.length); j++) {
            row.push(channelOptions[j]);
        }
        keyboardRows.push(row);
    }

    if (selectedChannels.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedChannels.length} selected)`, callback_data: 'channels_done' }]);
    }

    const message = `🎬 <b>Select Channels to Post To</b>\n\n` +
        `Select primary channel (ArcXzone is common for all)\n` +
        `You can select 1-2 channels total\n` +
        `${selectedChannels.length > 0 ? `\n<b>Selected:</b> ${selectedChannels.map(c => CHANNELS[c]?.title || c).join(', ')}` : ''}`;

    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

// Multiple selection audio
const showAudioSelection = async (chatId, selectedAudios = [], messageId = null) => {
    const audioKeys = Object.keys(AUDIO_OPTIONS);
    const keyboardRows = [];

    for (let i = 0; i < audioKeys.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, audioKeys.length); j++) {
            const audioKey = audioKeys[j];
            const isSelected = selectedAudios.includes(audioKey);
            row.push({
                text: `${isSelected ? '✅' : ''} ${AUDIO_OPTIONS[audioKey][2]}`,
                callback_data: `audio_${audioKey}`
            });
        }
        keyboardRows.push(row);
    }

    keyboardRows.push([{ text: '✏️ Custom Audio/Language', callback_data: 'audio_custom' }]);

    if (selectedAudios.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedAudios.length} selected)`, callback_data: 'audio_done' }]);
    } else {
        keyboardRows.push([{ text: '⏭️ Skip', callback_data: 'audio_skip' }]);
    }

    const selected = selectedAudios.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedAudios.map(a => AUDIO_OPTIONS[a]?.[0] || a).join(', '))}`
        : '';

    const message = `🎧 <b>Select Audio/Language (Multiple allowed)</b>\n\nTap to select multiple:${selected}`;
    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

// Multiple selection quality
const showQualitySelection = async (chatId, selectedQualities = [], messageId = null) => {
    const keyboardRows = [];

    for (let i = 0; i < QUALITY_PRESETS.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, QUALITY_PRESETS.length); j++) {
            const quality = QUALITY_PRESETS[j];
            const isSelected = selectedQualities.includes(quality);
            row.push({
                text: `${isSelected ? '✅' : ''} ${quality}`,
                callback_data: `quality_${quality.replace(/\s/g, '_')}`
            });
        }
        keyboardRows.push(row);
    }

    keyboardRows.push([{ text: '✏️ Custom Quality', callback_data: 'quality_custom' }]);

    if (selectedQualities.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedQualities.length} selected)`, callback_data: 'quality_done' }]);
    } else {
        keyboardRows.push([{ text: '⏭️ Skip', callback_data: 'quality_skip' }]);
    }

    const selected = selectedQualities.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedQualities.join(', '))}`
        : '';

    const message = `🎞️ <b>Select Quality (Multiple allowed)</b>\n\nTap to select multiple:${selected}`;
    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

// Multiple selection genre
const showGenreSelection = async (chatId, selectedGenres = [], messageId = null) => {
    const keyboardRows = [];

    for (let i = 0; i < GENRE_OPTIONS.length; i += 3) {
        const row = [];
        for (let j = i; j < Math.min(i + 3, GENRE_OPTIONS.length); j++) {
            const genre = GENRE_OPTIONS[j];
            const isSelected = selectedGenres.includes(genre);
            row.push({
                text: `${isSelected ? '✅' : ''} ${genre}`,
                callback_data: `genre_${genre}`
            });
        }
        keyboardRows.push(row);
    }

    keyboardRows.push([
        { text: '✏️ Custom Genres', callback_data: 'genre_custom' }
    ]);

    if (selectedGenres.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedGenres.length} selected)`, callback_data: 'genre_done' }]);
    } else {
        keyboardRows.push([{ text: '⏭️ Skip', callback_data: 'genre_skip' }]);
    }

    const selected = selectedGenres.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedGenres.join(', '))}`
        : '';

    const message = `🎭 <b>Select Genres (Multiple allowed)</b>\n\nTap to select multiple:${selected}`;
    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

// --- REPORT COMMANDS ---

// Generate and send report
async function sendReport(chatId, reportType, days = 7) {
    const report = generateReport(reportType, days);
    
    if (report.hasPosts) {
        // Split message if too long (Telegram limit is 4096)
        const maxLength = 4000;
        if (report.text.length > maxLength) {
            const parts = report.text.match(/[\s\S]{1,4000}/g) || [];
            for (let i = 0; i < parts.length; i++) {
                const isLast = i === parts.length - 1;
                await bot.sendMessage(chatId, parts[i], { 
                    parse_mode: 'HTML',
                    disable_web_page_preview: true 
                });
                if (!isLast) await new Promise(resolve => setTimeout(resolve, 500));
            }
        } else {
            await bot.sendMessage(chatId, report.text, { 
                parse_mode: 'HTML',
                disable_web_page_preview: true 
            });
        }
    } else {
        await bot.sendMessage(chatId, report.text, { parse_mode: 'HTML' });
    }
}

// --- BOT COMMANDS ---

bot.onText(/\/start/, async (msg) => {
    const { id: chatId } = msg.chat;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized access.');

    await bot.sendMessage(chatId,
        '🎬 <b>ArcXzone Post Creator Bot</b>\n\n' +
        '<b>Commands:</b>\n' +
        '/createpost — Create a new post\n' +
        '/report — Show report options\n' +
        '/today — Show today\'s posts\n' +
        '/yesterday — Show yesterday\'s posts\n' +
        '/last7 — Show last 7 days report\n' +
        '/allposts — Show all posts history\n' +
        '/cancel — Cancel current post\n' +
        '/channels — List configured channels\n' +
        '/verify — Verify channel access\n\n' +
        '<b>Post includes:</b>\n' +
        '• Dual channel posting (ArcXzone + one other channel)\n' +
        '• Title & Year (in caption only)\n' +
        '• Season & Episodes (on IMAGE only, not in caption)\n' +
        '• FULLY CENTERED text overlay with dark gradient background\n' +
        '• Title with year at top of overlay, season/episode below\n' +
        '• White text with text shadow for perfect readability\n' +
        '• Audio / Language (multiple selection)\n' +
        '• Quality (multiple selection)\n' +
        '• Genres (multiple selection)\n' +
        '• Download + Website buttons (side by side)\n' +
        '• Follow buttons for other channels (except main channel)\n' +
        '• Automatic post tracking and reporting',
        { parse_mode: 'HTML' }
    );
});

// Report menu
bot.onText(/\/report/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized.');
    
    const keyboard = {
        inline_keyboard: [
            [{ text: '📅 Today\'s Posts', callback_data: 'report_today' }],
            [{ text: '📆 Yesterday\'s Posts', callback_data: 'report_yesterday' }],
            [{ text: '📊 Last 7 Days', callback_data: 'report_last7' }],
            [{ text: '📚 All Posts History', callback_data: 'report_all' }],
            [{ text: '❌ Close', callback_data: 'report_close' }]
        ]
    };
    
    await bot.sendMessage(chatId, 
        '📊 <b>Post Reports</b>\n\nSelect the report type you want to generate:', 
        { parse_mode: 'HTML', reply_markup: keyboard }
    );
});

// Quick report commands
bot.onText(/\/today/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    await sendReport(msg.chat.id, 'today');
});

bot.onText(/\/yesterday/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    await sendReport(msg.chat.id, 'yesterday');
});

bot.onText(/\/last7/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    await sendReport(msg.chat.id, 'last7');
});

bot.onText(/\/allposts/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    await sendReport(msg.chat.id, 'all');
});

bot.onText(/\/createpost/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized.');

    userStates[msg.from.id] = {
        step: STEPS.AWAITING_TYPE,
        data: {
            audio: [],
            quality: [],
            genres: [],
            channels: []
        }
    };

    await showChannelSelection(chatId);
});

bot.onText(/\/channels/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    let message = '📢 <b>Configured Channels:</b>\n\n';
    for (const [key, ch] of Object.entries(CHANNELS)) {
        message += `<b>${ch.title}</b> (${key})\n   ID: <code>${ch.id}</code>\n   Username: ${ch.username || 'N/A'}\n`;

        const followChannels = FOLLOW_CONFIG[key]?.channels || [];
        if (followChannels.length > 0) {
            message += `   Follows: ${followChannels.map(f => f.title).join(', ')}\n`;
        } else {
            message += `   Follows: None (main channel)\n`;
        }
        message += `\n`;
    }
    message += '<i>Use /verify to check bot access</i>';
    bot.sendMessage(msg.chat.id, message, { parse_mode: 'HTML' });
});

bot.onText(/\/verify/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '🔍 Verifying channel access...', { parse_mode: 'HTML' });
    let results = '🔍 <b>Channel Access Verification:</b>\n\n';
    for (const [key, ch] of Object.entries(CHANNELS)) {
        try {
            const chat = await bot.getChat(ch.id);
            results += `✅ <b>${ch.title}</b>\n   ID: <code>${ch.id}</code>\n   Title: ${chat.title}\n\n`;
        } catch (error) {
            results += `❌ <b>${ch.title}</b>\n   ID: <code>${ch.id}</code>\n   Error: ${error.message}\n\n`;
        }
    }
    bot.sendMessage(chatId, results, { parse_mode: 'HTML' });
});

bot.onText(/\/cancel/, (msg) => {
    if (!isAdmin(msg.from.id)) return;
    const chatId = msg.chat.id;
    if (userStates[msg.from.id] && userStates[msg.from.id].step !== STEPS.IDLE) {
        delete userStates[msg.from.id];
        bot.sendMessage(chatId, '❌ Cancelled. Use /createpost to start fresh.');
    } else {
        bot.sendMessage(chatId, 'Nothing to cancel.');
    }
});

// --- CALLBACK HANDLER ---
bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const userId = query.from.id;
    const msgId = query.message.message_id;
    const data = query.data;

    if (!isAdmin(userId)) return bot.answerCallbackQuery(query.id, { text: 'Unauthorized.' });

    // Handle report callbacks
    if (data === 'report_today') {
        await bot.answerCallbackQuery(query.id);
        await sendReport(chatId, 'today');
        try { await bot.deleteMessage(chatId, msgId); } catch(e) {}
        return;
    }
    
    if (data === 'report_yesterday') {
        await bot.answerCallbackQuery(query.id);
        await sendReport(chatId, 'yesterday');
        try { await bot.deleteMessage(chatId, msgId); } catch(e) {}
        return;
    }
    
    if (data === 'report_last7') {
        await bot.answerCallbackQuery(query.id);
        await sendReport(chatId, 'last7');
        try { await bot.deleteMessage(chatId, msgId); } catch(e) {}
        return;
    }
    
    if (data === 'report_all') {
        await bot.answerCallbackQuery(query.id);
        await sendReport(chatId, 'all');
        try { await bot.deleteMessage(chatId, msgId); } catch(e) {}
        return;
    }
    
    if (data === 'report_close') {
        await bot.answerCallbackQuery(query.id);
        try { await bot.deleteMessage(chatId, msgId); } catch(e) {}
        return;
    }

    const state = userStates[userId];
    if (!state || state.step === STEPS.IDLE) {
        return bot.answerCallbackQuery(query.id, { text: 'Use /createpost to begin.' });
    }

    // ── CHANNEL SELECTION ──
    if (data.startsWith('channel_') && state.step === STEPS.AWAITING_TYPE) {
        const channel = data.replace('channel_', '');
        if (!state.data.channels) state.data.channels = [];

        const index = state.data.channels.indexOf(channel);
        if (index > -1) {
            state.data.channels.splice(index, 1);
            bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} removed` });
        } else {
            if (state.data.channels.length < 2) {
                state.data.channels.push(channel);
                bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} added!` });
            } else {
                return bot.answerCallbackQuery(query.id, { text: 'Maximum 2 channels allowed!' });
            }
        }
        await showChannelSelection(chatId, state.data.channels, msgId);
        return;
    }

    if (data === 'channels_done' && state.step === STEPS.AWAITING_TYPE) {
        if (!state.data.channels || state.data.channels.length === 0) {
            return bot.answerCallbackQuery(query.id, { text: 'Please select at least one channel!' });
        }

        // Check if ArcXzone is selected (required)
        if (!state.data.channels.includes('ARCXZONE')) {
            return bot.answerCallbackQuery(query.id, { text: 'ArcXzone must be selected as common channel!' });
        }

        state.step = STEPS.AWAITING_TITLE;
        await bot.editMessageText(
            `✅ Selected channels: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n\nSend the <b>TITLE</b> of the content:`,
            { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
        );
        return bot.answerCallbackQuery(query.id, { text: 'Channels selected!' });
    }

    // ── SEASON/EPISODE FORMAT SELECTION ──
    if (data.startsWith('format_') && state.step === STEPS.AWAITING_SEASON_FORMAT) {
        if (data === 'format_skip') {
            state.data.season = null;
            state.data.episode = null;
            state.data.seasonFormat = null;
            state.step = STEPS.AWAITING_AUDIO;
            await showAudioSelection(chatId);
            return bot.answerCallbackQuery(query.id, { text: 'Season/Episode skipped!' });
        }

        if (data === 'format_custom') {
            state.data._awaitingCustomFormat = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Season/Episode Format</b>\n\n` +
                `Use {season} for season number and {episode} for episode number.\n\n` +
                `Examples:\n` +
                `• "Season {season} | Episodes {episode}"\n` +
                `• "S{season} - E{episode}"\n` +
                `• "{season} Seasons, {episode} Episodes"\n\n` +
                `Type your custom format:`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Enter custom format:' });
        }

        const format = data.replace('format_', '');
        state.data.seasonFormat = format;
        state.step = STEPS.AWAITING_SEASON;
        await bot.editMessageText(
            `✅ Format selected: ${format.replace('{season}', '3').replace('{episode}', '70')}\n\n` +
            `📺 Send the <b>SEASON NUMBER</b> (e.g. "3" for Season 3, or "3,7" for multiple seasons):\n` +
            `You can enter multiple seasons separated by commas like "1,2,3"`,
            { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
        );
        return bot.answerCallbackQuery(query.id, { text: 'Format selected!' });
    }

    // ── AUDIO (Multiple Selection) ──
    if (data.startsWith('audio_') && state.step === STEPS.AWAITING_AUDIO) {
        if (data === 'audio_skip') {
            state.data.audio = ['NOT_SPECIFIED'];
            state.step = STEPS.AWAITING_QUALITY;
            await showQualitySelection(chatId, [], msgId);
            return bot.answerCallbackQuery(query.id, { text: 'Audio skipped!' });
        }

        if (data === 'audio_done') {
            state.step = STEPS.AWAITING_QUALITY;
            await showQualitySelection(chatId, state.data.quality || [], msgId);
            return bot.answerCallbackQuery(query.id, { text: 'Audio selection done!' });
        }

        if (data === 'audio_custom') {
            state.data._awaitingCustomAudio = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Audio/Language</b>\n\nType the audio info (e.g. "Hindi & English (Dual Audio)"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Type your audio info:' });
        }

        const audioKey = data.replace('audio_', '');
        if (AUDIO_OPTIONS[audioKey]) {
            if (!state.data.audio) state.data.audio = [];
            const index = state.data.audio.indexOf(audioKey);
            if (index > -1) {
                state.data.audio.splice(index, 1);
                bot.answerCallbackQuery(query.id, { text: `${AUDIO_OPTIONS[audioKey][0]} removed` });
            } else {
                state.data.audio.push(audioKey);
                bot.answerCallbackQuery(query.id, { text: `${AUDIO_OPTIONS[audioKey][0]} added!` });
            }
            await showAudioSelection(chatId, state.data.audio, msgId);
            return;
        }
    }

    // ── QUALITY (Multiple Selection) ──
    if (data.startsWith('quality_') && state.step === STEPS.AWAITING_QUALITY) {
        if (data === 'quality_skip') {
            state.data.quality = [];
            state.step = STEPS.AWAITING_GENRES;
            await showGenreSelection(chatId, [], msgId);
            return bot.answerCallbackQuery(query.id, { text: 'Quality skipped!' });
        }

        if (data === 'quality_done') {
            state.step = STEPS.AWAITING_GENRES;
            await showGenreSelection(chatId, state.data.genres || [], msgId);
            return bot.answerCallbackQuery(query.id, { text: 'Quality selection done!' });
        }

        if (data === 'quality_custom') {
            state.data._awaitingCustomQuality = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Quality</b>\n\nType the quality info (e.g. "480p, 720p, 1080p"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Type quality info:' });
        }

        const qualityValue = data.replace('quality_', '').replace(/_/g, ' ');
        if (QUALITY_PRESETS.includes(qualityValue)) {
            if (!state.data.quality) state.data.quality = [];
            const index = state.data.quality.indexOf(qualityValue);
            if (index > -1) {
                state.data.quality.splice(index, 1);
                bot.answerCallbackQuery(query.id, { text: `${qualityValue} removed` });
            } else {
                state.data.quality.push(qualityValue);
                bot.answerCallbackQuery(query.id, { text: `${qualityValue} added!` });
            }
            await showQualitySelection(chatId, state.data.quality, msgId);
            return;
        }
    }

    // ── GENRES (Multiple Selection) ──
    if (data.startsWith('genre_') && state.step === STEPS.AWAITING_GENRES) {
        if (data === 'genre_skip') {
            state.data.genres = [];
            state.step = STEPS.AWAITING_IMAGE;
            await bot.editMessageText(
                `⏭️ Genres skipped.\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Genres skipped!' });
        }

        if (data === 'genre_done') {
            state.step = STEPS.AWAITING_IMAGE;
            await bot.editMessageText(
                `✅ Genres: <b>${escapeHtml(state.data.genres.join(', '))}</b>\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Genres saved!' });
        }

        if (data === 'genre_custom') {
            state.data._awaitingCustomGenre = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Genres</b>\n\nType genres separated by commas (e.g. "Action, Comedy, Thriller"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Type genres:' });
        }

        const genre = data.replace('genre_', '');
        if (GENRE_OPTIONS.includes(genre)) {
            if (!state.data.genres) state.data.genres = [];
            const idx = state.data.genres.indexOf(genre);
            if (idx > -1) {
                state.data.genres.splice(idx, 1);
                bot.answerCallbackQuery(query.id, { text: `${genre} removed` });
            } else {
                state.data.genres.push(genre);
                bot.answerCallbackQuery(query.id, { text: `${genre} added!` });
            }
            await showGenreSelection(chatId, state.data.genres, msgId);
            return;
        }
    }

    bot.answerCallbackQuery(query.id);
});

// --- TEXT MESSAGE HANDLER ---
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;

    if (text && text.startsWith('/')) return;
    if (!isAdmin(userId)) return;

    const state = userStates[userId];
    if (!state || state.step === STEPS.IDLE) return;

    // Handle custom text inputs
    if (state.data._awaitingCustomFormat) {
        if (!text || !text.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid format.');
        if (!text.includes('{season}') && !text.includes('{episode}')) {
            return bot.sendMessage(chatId, '⚠️ Format must include {season} and/or {episode} placeholders!');
        }
        state.data.seasonFormat = text.trim();
        state.data._awaitingCustomFormat = false;
        state.step = STEPS.AWAITING_SEASON;
        await bot.sendMessage(chatId,
            `✅ Custom format saved: ${text.trim().replace('{season}', '3').replace('{episode}', '70')}\n\n` +
            `📺 Send the <b>SEASON NUMBER</b> (e.g. "3" for Season 3, or "3,7" for multiple seasons):\n` +
            `You can enter multiple seasons separated by commas like "1,2,3"`,
            { parse_mode: 'HTML' }
        );
        return;
    }

    if (state.data._awaitingCustomAudio) {
        if (!text || !text.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid audio info.');
        state.data.customAudio = text.trim();
        state.data._awaitingCustomAudio = false;
        state.step = STEPS.AWAITING_QUALITY;
        await bot.sendMessage(chatId, `✅ Audio: <b>${escapeHtml(text.trim())}</b>`, { parse_mode: 'HTML' });
        await showQualitySelection(chatId);
        return;
    }

    if (state.data._awaitingCustomQuality) {
        if (!text || !text.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid quality info.');
        if (!state.data.quality) state.data.quality = [];
        const customQualities = text.split(',').map(q => q.trim()).filter(Boolean);
        state.data.quality.push(...customQualities);
        state.data._awaitingCustomQuality = false;
        state.step = STEPS.AWAITING_GENRES;
        await bot.sendMessage(chatId, `✅ Quality: <b>${escapeHtml(customQualities.join(', '))}</b>`, { parse_mode: 'HTML' });
        await showGenreSelection(chatId);
        return;
    }

    if (state.data._awaitingCustomGenre) {
        if (!text || !text.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid genres.');
        state.data.genres = text.split(',').map(g => g.trim()).filter(Boolean);
        state.data._awaitingCustomGenre = false;
        state.step = STEPS.AWAITING_IMAGE;
        await bot.sendMessage(chatId,
            `✅ Genres: <b>${escapeHtml(state.data.genres.join(', '))}</b>\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
            { parse_mode: 'HTML' }
        );
        return;
    }

    switch (state.step) {
        case STEPS.AWAITING_TITLE: {
            if (!text || !text.trim()) return bot.sendMessage(chatId, '⚠️ Please send a valid title.');
            state.data.title = text.trim();
            state.step = STEPS.AWAITING_YEAR;
            await bot.sendMessage(chatId,
                `✅ Title: <b>${escapeHtml(text.trim())}</b>\n\n📅 Send the <b>YEAR</b> (e.g. "2025"):`,
                { parse_mode: 'HTML' }
            );
            break;
        }

        case STEPS.AWAITING_YEAR: {
            const year = text && text.trim();
            if (!year || !/^\d{4}$/.test(year)) {
                return bot.sendMessage(chatId, '⚠️ Please enter a valid 4-digit year (e.g. "2025").');
            }
            state.data.year = year;

            // Check if any selected channel is WEBSERIES or ANIME
            const hasSeriesOrAnime = state.data.channels.some(ch => ch === 'WEBSERIES' || ch === 'ANIME');
            if (hasSeriesOrAnime) {
                state.step = STEPS.AWAITING_SEASON_FORMAT;
                await showSeasonFormatSelection(chatId);
            } else {
                state.step = STEPS.AWAITING_AUDIO;
                await showAudioSelection(chatId);
            }
            break;
        }

        case STEPS.AWAITING_SEASON: {
            if (text && text.toLowerCase() === 'skip') {
                state.data.season = null;
                state.data.episode = null;
                state.step = STEPS.AWAITING_AUDIO;
                await showAudioSelection(chatId);
                break;
            }

            const season = text && text.trim();
            if (!season) {
                return bot.sendMessage(chatId, '⚠️ Please enter a valid season number (e.g. "3") or multiple seasons (e.g. "1,2,3") or type "skip".');
            }
            state.data.season = season;
            state.step = STEPS.AWAITING_EPISODE;
            await bot.sendMessage(chatId,
                `✅ Season: ${season}\n\n📺 Send the <b>EPISODE NUMBER</b> (e.g. "70" for 70 episodes, or "1-70" for range):\n` +
                `You can enter single number, range (1-70), or multiple (10,20,30)`,
                { parse_mode: 'HTML' }
            );
            break;
        }

        case STEPS.AWAITING_EPISODE: {
            if (text && text.toLowerCase() === 'skip') {
                state.data.episode = null;
            } else {
                const episode = text && text.trim();
                if (!episode) {
                    return bot.sendMessage(chatId, '⚠️ Please enter a valid episode number (e.g. "70") or range (e.g. "1-70") or type "skip".');
                }
                state.data.episode = episode;
            }
            state.step = STEPS.AWAITING_AUDIO;
            await showAudioSelection(chatId);
            break;
        }

        case STEPS.AWAITING_IMAGE: {
            if (!msg.photo) {
                return bot.sendMessage(chatId, '⚠️ Please send an <b>IMAGE</b> as a photo (not a link).', { parse_mode: 'HTML' });
            }
            const photo = msg.photo[msg.photo.length - 1];
            await bot.sendMessage(chatId, '📸 Image received! Processing with centered text overlay and dark shade...');
            try {
                const imageBuffer = await downloadImage(photo.file_id);
                // Fully responsive text overlay with centered alignment and dark gradient
                const processedImage = await addTextToImage(imageBuffer, state.data.title, state.data.year, state.data.season, state.data.episode, state.data.seasonFormat);
                state.data.imageBuffer = processedImage;
                state.data.processedImage = processedImage;
                state.step = STEPS.AWAITING_TELEGRAM_LINK;

                let audioMsg = '';
                if (state.data.audio && state.data.audio.length > 0 && state.data.audio[0] !== 'NOT_SPECIFIED') {
                    const audioNames = state.data.audio.map(audioKey => {
                        const audioDetails = AUDIO_OPTIONS[audioKey];
                        return audioDetails ? audioDetails[0] : audioKey;
                    });
                    audioMsg = audioNames.join(', ');
                } else if (state.data.customAudio) {
                    audioMsg = state.data.customAudio;
                } else {
                    audioMsg = 'Not specified';
                }

                const qualityMsg = state.data.quality && state.data.quality.length > 0
                    ? state.data.quality.join(', ')
                    : 'Not specified';

                let seasonEpisodeInfo = '';
                if (state.data.season && state.data.episode) {
                    seasonEpisodeInfo = `\n📺 Season ${state.data.season} | Episodes ${state.data.episode} (on image only)`;
                } else if (state.data.season) {
                    seasonEpisodeInfo = `\n📺 Season ${state.data.season} (on image only)`;
                } else if (state.data.episode) {
                    seasonEpisodeInfo = `\n📺 Episodes ${state.data.episode} (on image only)`;
                }

                await bot.sendMessage(chatId,
                    `✅ Image processed with FULLY CENTERED TEXT!\n\n` +
                    `📌 Title: ${escapeHtml(state.data.title)}${seasonEpisodeInfo}\n` +
                    `📅 Year: ${state.data.year}\n` +
                    `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                    `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                    `🎭 Genres: ${state.data.genres && state.data.genres.length ? escapeHtml(state.data.genres.join(', ')) : 'Not specified'}\n\n` +
                    `📥 Now send the <b>TELEGRAM DOWNLOAD LINK</b>:`,
                    { parse_mode: 'HTML' }
                );
            } catch (error) {
                console.error('Image processing error:', error);
                bot.sendMessage(chatId, `❌ Image processing failed: ${error.message}\n\nTry a different image.`);
            }
            break;
        }

        case STEPS.AWAITING_TELEGRAM_LINK: {
            if (!text || !text.startsWith('http')) {
                return bot.sendMessage(chatId, '⚠️ Please send a valid URL (starting with http:// or https://).');
            }
            state.data.telegramLink = text;
            await bot.sendMessage(chatId, '📝 Sending posts to channels...');

            try {
                // Send to ArcXzone first (always included)
                await sendFinalPost(state.data, 'ARCXZONE', chatId);

                // Send to other selected channels (excluding ArcXzone)
                for (const channel of state.data.channels) {
                    if (channel !== 'ARCXZONE') {
                        await sendFinalPost(state.data, channel, chatId, true);
                        await new Promise(resolve => setTimeout(resolve, 1000)); // Delay between posts
                    }
                }

                await bot.sendMessage(chatId,
                    `✅ <b>All posts sent successfully!</b>\n\n` +
                    `📢 Posted to: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}`,
                    { parse_mode: 'HTML' }
                );
            } catch (e) {
                console.error('sendFinalPost error:', e);
                await bot.sendMessage(chatId, `❌ Some posts failed to send. Check logs for details.`);
            }
            delete userStates[userId];
            break;
        }

        default:
            bot.sendMessage(chatId, '❌ Something went wrong. Use /cancel and /createpost to restart.');
    }
});

// --- EXPRESS SERVER ---
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        bot: 'ArcXzone Post Creator Bot',
        version: '9.0',
        channels: Object.keys(CHANNELS),
        totalPosts: postsDatabase.length,
        features: [
            'Dual channel posting (ArcXzone + one other)',
            'Flexible Season & Episode formatting (ON IMAGE ONLY)',
            'Multiple seasons/episodes support (e.g., "1,2,3" or "1-70")',
            'Custom format option for season/episode display',
            'FULLY CENTERED TEXT OVERLAY with dark gradient background',
            'Title (with year) displayed prominently at top of overlay',
            'Season/Episode info displayed below title (if provided)',
            'White text with text shadow for perfect contrast',
            'Audio/Language selection (multiple)',
            'Quality selection (multiple)',
            'Genre selection (multiple)',
            'Download + Website buttons (side by side)',
            'Follow buttons for other channels (except main channel)',
            'Direct image upload',
            'POST TRACKING & REPORTING - View today, yesterday, last 7 days, or all posts',
            'Beautiful formatted reports with post links'
        ]
    });
});

app.listen(port, async () => {
    console.log(`\n✅ Bot started on port ${port}`);
    console.log(`👤 Admin ID: ${ADMIN_USER_ID}`);
    console.log(`📚 Loaded ${postsDatabase.length} posts from database`);
    console.log(`\n📢 Configured Channels:`);
    for (const [key, ch] of Object.entries(CHANNELS)) {
        console.log(`   • ${ch.title} (${key}): ${ch.id}`);
        try {
            const chat = await bot.getChat(ch.id);
            console.log(`     ✅ Access verified: ${chat.title}`);
        } catch (e) {
            console.log(`     ❌ Cannot access: ${e.message}`);
        }

        const followChannels = FOLLOW_CONFIG[key]?.channels || [];
        if (followChannels.length > 0) {
            console.log(`     📢 Follow buttons: ${followChannels.map(f => f.title).join(', ')}`);
        } else {
            console.log(`     📢 Follow buttons: None (main channel)`);
        }
    }
    console.log(`\n🎧 Audio options: ${Object.keys(AUDIO_OPTIONS).length}`);
    console.log(`🎞️  Quality presets: ${QUALITY_PRESETS.length}`);
    console.log(`🎭 Genre options: ${GENRE_OPTIONS.length}`);
    console.log(`📺 Season/Episode Features:`);
    console.log(`   • Multiple format options (Season X | Episodes Y, SX EY, etc.)`);
    console.log(`   • Custom format support`);
    console.log(`   • Multiple seasons (e.g., "1,2,3")`);
    console.log(`   • Episode ranges (e.g., "1-70")`);
    console.log(`   • Season/Episode shown on IMAGE only (not in caption)`);
    console.log(`🔘 Button Layout:`);
    console.log(`   • Row 1: Download + Website (side by side)`);
    console.log(`   • Row 2: Follow buttons for other channels (if not main channel)`);
    console.log(`\n✨ TEXT OVERLAY FEATURES:`);
    console.log(`   • TEXT IS PERFECTLY CENTERED HORIZONTALLY`);
    console.log(`   • Dark gradient overlay at bottom of image`);
    console.log(`   • Title (with year) displayed prominently at top of overlay`);
    console.log(`   • Season/Episode info displayed below title (if provided)`);
    console.log(`   • White text with text shadow for perfect contrast`);
    console.log(`   • Responsive font sizing based on image dimensions`);
    console.log(`   • Subtle border line at top of overlay`);
    console.log(`\n📊 REPORT COMMANDS:`);
    console.log(`   • /report - Show report options menu`);
    console.log(`   • /today - Show today's posts`);
    console.log(`   • /yesterday - Show yesterday's posts`);
    console.log(`   • /last7 - Show last 7 days report`);
    console.log(`   • /allposts - Show all posts history`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup
process.on('exit', () => {
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    savePostsDatabase();
});

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));