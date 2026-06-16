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

// Channel usernames for post links (without @)
const CHANNEL_USERNAMES = {
    WEBSERIES: 'ArcXzone_SeriesHub',
    ANIME: 'ArcXzone_Animeverse',
    MOVIES: 'ArcXzone_MovieVault',
    ARCXZONE: 'arcxzoneteam'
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
        channels: []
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
    'Political', 'Dystopian', 'Cyberpunk', 'Psychological Thriller',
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

// Create temp directory
const tempDir = path.join(__dirname, 'temp_images');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

// Create reports directory for combined images
const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir);

// Initialize Express
const app = express();
const port = process.env.PORT || 3001;

// Initialize Bot
const bot = new TelegramBot(BOT_TOKEN, {
    polling: true,
    request: { timeout: 30000 }
});

// ─────────────────────────────────────────────────────────────────────────────
// IN-MEMORY POST LOG (no database needed)
// Structure: postLog[dateString] = { MOVIES: [...], WEBSERIES: [...], ANIME: [...] }
// Each entry: { title, year, messageId, channelType, imageBuffer }
// dateString format: 'YYYY-MM-DD'
// ─────────────────────────────────────────────────────────────────────────────
const postLog = {};

// Maps category → which channel username to use for links
const REPORT_CHANNEL_MAP = {
    MOVIES: 'ArcXzone_MovieVault',
    WEBSERIES: 'ArcXzone_SeriesHub',
    ANIME: 'ArcXzone_Animeverse'
};

// Determine which category a channel type belongs to for the log
const getCategoryForChannel = (channelType) => {
    if (channelType === 'MOVIES') return 'MOVIES';
    if (channelType === 'WEBSERIES') return 'WEBSERIES';
    if (channelType === 'ANIME') return 'ANIME';
    return null; // ARCXZONE not tracked separately
};

// Save a post to in-memory log with image
const logPost = async (title, year, messageId, channelType, imageBuffer) => {
    const category = getCategoryForChannel(channelType);
    if (!category) return;

    const today = getTodayString();
    if (!postLog[today]) postLog[today] = { MOVIES: [], WEBSERIES: [], ANIME: [] };

    // Avoid duplicates (same title+year on same day in same category)
    const exists = postLog[today][category].some(
        p => p.title === title && p.year === year
    );
    if (!exists) {
        postLog[today][category].push({ 
            title, 
            year, 
            messageId, 
            channelType,
            imageBuffer: imageBuffer // Store image for collage
        });
    }
};

const getTodayString = () => {
    const now = new Date();
    return now.toISOString().split('T')[0]; // 'YYYY-MM-DD'
};

// Get posts for a given category in the last 7 days, grouped by date
const getReportData = (category) => {
    const result = {}; // dateString → array of posts
    const now = new Date();

    for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];

        if (postLog[dateStr] && postLog[dateStr][category] && postLog[dateStr][category].length > 0) {
            result[dateStr] = postLog[dateStr][category];
        }
    }
    return result;
};

// Get all posts for a category in the last 7 days (for combined collage)
const getAllPostsLast7Days = (category) => {
    const allPosts = [];
    const now = new Date();
    
    for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        if (postLog[dateStr] && postLog[dateStr][category]) {
            allPosts.push(...postLog[dateStr][category]);
        }
    }
    return allPosts;
};

// Create collage from multiple images
const createImageCollage = async (images, title, isWeekly = false) => {
    if (!images || images.length === 0) return null;
    
    try {
        const numImages = images.length;
        const cols = Math.min(3, Math.ceil(Math.sqrt(numImages)));
        const rows = Math.ceil(numImages / cols);
        
        const thumbWidth = 300;
        const thumbHeight = 450;
        const gap = 10;
        
        const collageWidth = cols * thumbWidth + (cols - 1) * gap;
        const collageHeight = rows * thumbHeight + (rows - 1) * gap;
        
        // Create array of sharp buffers for each image
        const resizedImages = await Promise.all(images.map(async (img) => {
            return await sharp(img.imageBuffer)
                .resize(thumbWidth, thumbHeight, { fit: 'cover' })
                .toBuffer();
        }));
        
        // Create composite image
        const composites = [];
        for (let i = 0; i < resizedImages.length; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const x = col * (thumbWidth + gap);
            const y = row * (thumbHeight + gap);
            composites.push({
                input: resizedImages[i],
                top: y,
                left: x
            });
        }
        
        let collage = sharp({
            create: {
                width: collageWidth,
                height: collageHeight,
                channels: 3,
                background: { r: 0, g: 0, b: 0 }
            }
        });
        
        collage = collage.composite(composites);
        
        // Add title overlay
        const titleBarHeight = 80;
        const titleY = collageHeight - titleBarHeight;
        
        const svgText = `<svg width="${collageWidth}" height="${collageHeight + titleBarHeight}">
            <defs>
                <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" style="stop-color:#000000;stop-opacity:0.8" />
                    <stop offset="100%" style="stop-color:#000000;stop-opacity:0.95" />
                </linearGradient>
            </defs>
            <rect x="0" y="${titleY}" width="${collageWidth}" height="${titleBarHeight}" fill="url(#grad)"/>
            <text x="${collageWidth/2}" y="${titleY + titleBarHeight/2 + 15}" 
                  font-family="Arial Black, sans-serif" font-size="36" 
                  fill="#FFFFFF" text-anchor="middle" font-weight="bold">
                ${escapeXml(title)}
            </text>
        </svg>`;
        
        const titleBuffer = Buffer.from(svgText);
        const finalCollage = await sharp(collage)
            .extend({
                top: 0,
                bottom: titleBarHeight,
                left: 0,
                right: 0,
                background: { r: 0, g: 0, b: 0 }
            })
            .composite([{ input: titleBuffer, blend: 'over' }])
            .jpeg({ quality: 85 })
            .toBuffer();
        
        return finalCollage;
    } catch (error) {
        console.error('Error creating collage:', error);
        return null;
    }
};

// Create combined weekly collage
const createWeeklyCollage = async (category) => {
    const allPosts = getAllPostsLast7Days(category);
    if (allPosts.length === 0) return null;
    
    return await createImageCollage(allPosts, `${category} - Weekly Recap`, true);
};

// Create daily collage
const createDailyCollage = async (posts, date) => {
    if (!posts || posts.length === 0) return null;
    
    const formattedDate = formatDateDisplay(date);
    return await createImageCollage(posts, `${formattedDate}`, false);
};

// Format date like "MAY 21, 2026"
const formatDateDisplay = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
                    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${months[parseInt(month) - 1]} ${parseInt(day)}, ${year}`;
};

// Build the report message for a category with combined images
const buildReportMessage = async (category, chatId) => {
    const data = getReportData(category);
    const channelUsername = REPORT_CHANNEL_MAP[category];

    const categoryEmojis = {
        MOVIES: '🎬',
        WEBSERIES: '📺',
        ANIME: '⛩️'
    };
    const categoryTitles = {
        MOVIES: 'MOVIES UPDATED',
        WEBSERIES: 'SERIES UPDATED',
        ANIME: 'ANIME UPDATED'
    };

    const emoji = categoryEmojis[category];
    const catTitle = categoryTitles[category];

    if (Object.keys(data).length === 0) {
        return `${emoji} <b>${catTitle}</b>\n\n<i>No posts in the last 7 days.</i>`;
    }

    let message = '';
    const sortedDates = Object.keys(data).sort((a, b) => b.localeCompare(a)); // newest first

    for (const dateStr of sortedDates) {
        const posts = data[dateStr];
        const displayDate = formatDateDisplay(dateStr);

        message += `${emoji} <b>${catTitle}</b>\n`;
        message += `<b>ON ${displayDate}</b>\n\n`;

        posts.forEach((post, index) => {
            const postUrl = `https://t.me/${channelUsername}/${post.messageId}`;
            const displayName = `${post.title} (${post.year})`;
            message += `${index + 1}. <a href="${postUrl}">${escapeHtml(displayName)}</a>\n`;
        });

        message += '\n';
        
        // Send daily collage
        const dailyCollage = await createDailyCollage(posts, dateStr);
        if (dailyCollage && chatId) {
            const tempPath = path.join(tempDir, `daily_${category}_${dateStr}.jpg`);
            await fs.promises.writeFile(tempPath, dailyCollage);
            await bot.sendPhoto(chatId, tempPath, {
                caption: `📅 Daily Recap: ${displayDate}`,
                parse_mode: 'HTML'
            });
            await fs.promises.unlink(tempPath).catch(() => {});
            await new Promise(r => setTimeout(r, 500));
        }
    }
    
    // Send weekly collage at the end
    const weeklyCollage = await createWeeklyCollage(category);
    if (weeklyCollage && chatId) {
        const tempPath = path.join(tempDir, `weekly_${category}.jpg`);
        await fs.promises.writeFile(tempPath, weeklyCollage);
        await bot.sendPhoto(chatId, tempPath, {
            caption: `📊 ${emoji} <b>WEEKLY RECAP - ${category}</b>\n\nAll updates from the last 7 days combined.`,
            parse_mode: 'HTML'
        });
        await fs.promises.unlink(tempPath).catch(() => {});
    }

    return message.trim();
};

// --- STATE MANAGEMENT ---
const userStates = {};

const STEPS = {
    IDLE: 'IDLE',
    AWAITING_TYPE: 'AWAITING_TYPE',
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

const getTextWidth = (text, fontSize) => {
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

const addTextToImage = async (imageBuffer, title, year, season = null, episode = null, seasonFormat = null) => {
    try {
        const metadata = await sharp(imageBuffer).metadata();
        const imageWidth = metadata.width;
        const imageHeight = metadata.height;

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

        const titleText = `${title} (${year})`;

        const barHeight = Math.min(220, Math.max(100, Math.floor(imageHeight * 0.18)));
        const padding = Math.max(20, Math.floor(imageWidth / 30));

        const calculateFontSize = (text, maxWidth, baseSize) => {
            let fontSize = baseSize;
            const textWidth = getTextWidth(text, fontSize);
            if (textWidth > maxWidth) {
                fontSize = Math.floor(fontSize * (maxWidth / textWidth));
            }
            return Math.min(baseSize, Math.max(18, fontSize));
        };

        const maxTextWidth = imageWidth - (padding * 2);

        let titleFontSize = Math.min(52, Math.max(28, Math.floor(imageWidth / 22)));
        titleFontSize = calculateFontSize(titleText, maxTextWidth, titleFontSize);

        let seasonFontSize = Math.floor(titleFontSize * 0.75);
        seasonFontSize = Math.min(38, Math.max(18, seasonFontSize));

        const titleWidth = getTextWidth(titleText, titleFontSize);
        const titleCenterX = (imageWidth - titleWidth) / 2;

        let seasonCenterX = null;
        if (seasonEpisodeText) {
            const seasonWidth = getTextWidth(seasonEpisodeText, seasonFontSize);
            seasonCenterX = (imageWidth - seasonWidth) / 2;
        }

        if (seasonEpisodeText) {
            const totalTextHeight = titleFontSize + seasonFontSize + 15;
            const startY = imageHeight - barHeight + ((barHeight - totalTextHeight) / 2);
            const titleY = startY + titleFontSize;
            const seasonY = startY + titleFontSize + 15 + seasonFontSize;

            let svgText = `<svg width="${imageWidth}" height="${imageHeight}">`;
            svgText += `<defs>`;
            svgText += `<linearGradient id="bottomGrad" x1="0%" y1="0%" x2="0%" y2="100%">`;
            svgText += `<stop offset="0%" style="stop-color:#000000;stop-opacity:0.75" />`;
            svgText += `<stop offset="40%" style="stop-color:#000000;stop-opacity:0.85" />`;
            svgText += `<stop offset="100%" style="stop-color:#000000;stop-opacity:0.95" />`;
            svgText += `</linearGradient>`;
            svgText += `<filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">`;
            svgText += `<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.8"/>`;
            svgText += `</filter>`;
            svgText += `</defs>`;
            svgText += `<rect x="0" y="${imageHeight - barHeight}" width="${imageWidth}" height="${barHeight}" fill="url(#bottomGrad)"/>`;
            svgText += `<line x1="0" y1="${imageHeight - barHeight}" x2="${imageWidth}" y2="${imageHeight - barHeight}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>`;
            svgText += `<text x="${titleCenterX}" y="${titleY}" font-family="'Arial Black', 'Helvetica', sans-serif" font-size="${titleFontSize}" fill="#FFFFFF" font-weight="900" filter="url(#textShadow)">`;
            svgText += `${escapeXml(titleText)}`;
            svgText += `</text>`;
            svgText += `<text x="${seasonCenterX}" y="${seasonY}" font-family="'Arial', 'Helvetica', sans-serif" font-size="${seasonFontSize}" fill="#E0E0E0" font-weight="600" filter="url(#textShadow)">`;
            svgText += `${escapeXml(seasonEpisodeText)}`;
            svgText += `</text>`;
            svgText += `</svg>`;

            const svgBuffer = Buffer.from(svgText);
            return await sharp(imageBuffer)
                .composite([{ input: svgBuffer, blend: 'over' }])
                .jpeg({ quality: 92 })
                .toBuffer();
        } else {
            const titleY = imageHeight - barHeight + (barHeight / 2) + (titleFontSize / 3);

            let svgText = `<svg width="${imageWidth}" height="${imageHeight}">`;
            svgText += `<defs>`;
            svgText += `<linearGradient id="bottomGrad" x1="0%" y1="0%" x2="0%" y2="100%">`;
            svgText += `<stop offset="0%" style="stop-color:#000000;stop-opacity:0.75" />`;
            svgText += `<stop offset="40%" style="stop-color:#000000;stop-opacity:0.85" />`;
            svgText += `<stop offset="100%" style="stop-color:#000000;stop-opacity:0.95" />`;
            svgText += `</linearGradient>`;
            svgText += `<filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">`;
            svgText += `<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.8"/>`;
            svgText += `</filter>`;
            svgText += `</defs>`;
            svgText += `<rect x="0" y="${imageHeight - barHeight}" width="${imageWidth}" height="${barHeight}" fill="url(#bottomGrad)"/>`;
            svgText += `<line x1="0" y1="${imageHeight - barHeight}" x2="${imageWidth}" y2="${imageHeight - barHeight}" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>`;
            svgText += `<text x="${titleCenterX}" y="${titleY}" font-family="'Arial Black', 'Helvetica', sans-serif" font-size="${titleFontSize}" fill="#FFFFFF" font-weight="900" filter="url(#textShadow)">`;
            svgText += `${escapeXml(titleText)}`;
            svgText += `</text>`;
            svgText += `</svg>`;

            const svgBuffer = Buffer.from(svgText);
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

// --- BUILD CAPTION ---
const buildPostCaption = (data, channelType) => {
    const titleLine = `🎬 <b>${escapeHtml(data.title)}</b>  (${escapeHtml(data.year)})\n`;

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

    let qualityLine = '';
    if (data.quality && data.quality.length > 0) {
        qualityLine = `⇒ <b>Quality:</b> <i>${escapeHtml(data.quality.join(', '))}</i>\n`;
    }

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

const getFollowButtons = (channelType) => {
    const config = FOLLOW_CONFIG[channelType];
    if (!config || !config.channels || config.channels.length === 0) return [];
    return config.channels.map(channel => ({
        text: `🔔 Follow ${channel.title}`,
        url: `https://t.me/${channel.username.replace('@', '')}`
    }));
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

    const inlineKeyboard = [];
    const firstRow = [
        { text: '📥 Download', url: data.telegramLink },
        { text: '🌐 Website', url: WEBSITE_URL }
    ];
    inlineKeyboard.push(firstRow);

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

        // ── LOG THE POST for reports with image ──
        // Log category channels (MOVIES, WEBSERIES, ANIME) for reports
        if (type !== 'ARCXZONE') {
            await logPost(data.title, data.year, result.message_id, type, data.imageBuffer);
        }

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
                `📊 Message ID: ${result.message_id}`,
                { parse_mode: 'HTML' }
            );
        }

        return result;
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

const showChannelSelection = async (chatId, selectedChannels = [], messageId = null) => {
    const channelOptions = [
        { text: `${selectedChannels.includes('ARCXZONE') ? '✅' : '⬜'} ArcXzone (Main)`, callback_data: 'channel_ARCXZONE' },
        { text: `${selectedChannels.includes('WEBSERIES') ? '✅' : '⬜'} Webseries`, callback_data: 'channel_WEBSERIES' },
        { text: `${selectedChannels.includes('ANIME') ? '✅' : '⬜'} Anime`, callback_data: 'channel_ANIME' },
        { text: `${selectedChannels.includes('MOVIES') ? '✅' : '⬜'} Movies`, callback_data: 'channel_MOVIES' }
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
        `Select any channels you want to post to (1-4 channels allowed)\n` +
        `No restrictions - choose any combination!\n` +
        `${selectedChannels.length > 0 ? `\n<b>Selected:</b> ${selectedChannels.map(c => CHANNELS[c]?.title || c).join(', ')}` : ''}`;

    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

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

    keyboardRows.push([{ text: '✏️ Custom Genres', callback_data: 'genre_custom' }]);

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

// --- BOT COMMANDS ---

bot.onText(/\/start/, async (msg) => {
    const { id: chatId } = msg.chat;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized access.');

    await bot.sendMessage(chatId,
        '🎬 <b>ArcXzone Post Creator Bot v10.0</b>\n\n' +
        '<b>✨ NEW FEATURES:</b>\n' +
        '• 📸 Combined image collages in reports\n' +
        '• 🎯 Any channel combination (no restrictions)\n' +
        '• 📊 Daily & Weekly visual recaps\n' +
        '• 🖼️ All post images combined beautifully\n\n' +
        '<b>Post Commands:</b>\n' +
        '/createpost — Create a new post\n' +
        '/cancel — Cancel current post\n\n' +
        '<b>Report Commands:</b>\n' +
        '/moviesreport — Last 7 days movies with image collages\n' +
        '/seriesreport — Last 7 days web series with image collages\n' +
        '/animereport — Last 7 days anime with image collages\n' +
        '/weeklyrecap — Get weekly recap for all categories\n\n' +
        '<b>Utility Commands:</b>\n' +
        '/channels — List configured channels\n' +
        '/verify — Verify channel access\n\n' +
        '<b>Post includes:</b>\n' +
        '• Multiple channel posting (any combination)\n' +
        '• Title & Year (in caption only)\n' +
        '• Season & Episodes (on IMAGE only)\n' +
        '• FULLY CENTERED text overlay\n' +
        '• Audio / Language (multiple selection)\n' +
        '• Quality (multiple selection)\n' +
        '• Genres (multiple selection)\n' +
        '• Download + Website buttons\n' +
        '• Follow buttons for other channels\n' +
        '• Auto-tracked with images for daily/weekly collages',
        { parse_mode: 'HTML' }
    );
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

// ─────────────────────────────────────────────────────────────────────────────
// REPORT COMMANDS WITH COMBINED IMAGES
// ─────────────────────────────────────────────────────────────────────────────

bot.onText(/\/moviesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating movies report with combined images...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('MOVIES', chatId);
    await bot.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
});

bot.onText(/\/seriesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating series report with combined images...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('WEBSERIES', chatId);
    await bot.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
});

bot.onText(/\/animereport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating anime report with combined images...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('ANIME', chatId);
    await bot.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
});

// Weekly recap for all categories
bot.onText(/\/weeklyrecap/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    
    await bot.sendMessage(chatId, '📊 Generating complete weekly recap with combined images...', { parse_mode: 'HTML' });
    
    const categories = ['MOVIES', 'WEBSERIES', 'ANIME'];
    for (const cat of categories) {
        const weeklyCollage = await createWeeklyCollage(cat);
        if (weeklyCollage) {
            const tempPath = path.join(tempDir, `weekly_full_${cat}.jpg`);
            await fs.promises.writeFile(tempPath, weeklyCollage);
            await bot.sendPhoto(chatId, tempPath, {
                caption: `📊 <b>WEEKLY RECAP - ${cat}</b>\n\nAll updates from the last 7 days combined into one beautiful collage.`,
                parse_mode: 'HTML'
            });
            await fs.promises.unlink(tempPath).catch(() => {});
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    
    await bot.sendMessage(chatId, '✅ Weekly recap completed! Use /moviesreport, /seriesreport, or /animereport for detailed daily breakdowns.', { parse_mode: 'HTML' });
});

// ─────────────────────────────────────────────────────────────────────────────
// Combined all-in-one report (bonus command)
// ─────────────────────────────────────────────────────────────────────────────
bot.onText(/\/report/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    const categories = ['MOVIES', 'WEBSERIES', 'ANIME'];
    for (const cat of categories) {
        await bot.sendMessage(chatId, `📊 Generating ${cat} report...`, { parse_mode: 'HTML' });
        const message = await buildReportMessage(cat, chatId);
        await bot.sendMessage(chatId, message, {
            parse_mode: 'HTML',
            disable_web_page_preview: true
        });
        await new Promise(r => setTimeout(r, 1000));
    }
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

    const state = userStates[userId];
    if (!state || state.step === STEPS.IDLE) {
        return bot.answerCallbackQuery(query.id, { text: 'Use /createpost to begin.' });
    }

    // ── CHANNEL SELECTION (NO RESTRICTIONS ANYMORE) ──
    if (data.startsWith('channel_') && state.step === STEPS.AWAITING_TYPE) {
        const channel = data.replace('channel_', '');
        if (!state.data.channels) state.data.channels = [];

        const index = state.data.channels.indexOf(channel);
        if (index > -1) {
            state.data.channels.splice(index, 1);
            bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} removed` });
        } else {
            if (state.data.channels.length < 4) { // Allow up to 4 channels now
                state.data.channels.push(channel);
                bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} added!` });
            } else {
                return bot.answerCallbackQuery(query.id, { text: 'Maximum 4 channels allowed!' });
            }
        }
        await showChannelSelection(chatId, state.data.channels, msgId);
        return;
    }

    if (data === 'channels_done' && state.step === STEPS.AWAITING_TYPE) {
        if (!state.data.channels || state.data.channels.length === 0) {
            return bot.answerCallbackQuery(query.id, { text: 'Please select at least one channel!' });
        }
        // Removed the requirement for ARCXZONE to always be selected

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
                `• "S{season} - E{episode}"\n\n` +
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
            `📺 Send the <b>SEASON NUMBER</b> (e.g. "3" or "1,2,3" for multiple):`,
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
            `📺 Send the <b>SEASON NUMBER</b> (e.g. "3"):`,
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
                return bot.sendMessage(chatId, '⚠️ Please enter a season number or type "skip".');
            }
            state.data.season = season;
            state.step = STEPS.AWAITING_EPISODE;
            await bot.sendMessage(chatId,
                `✅ Season: ${season}\n\n📺 Send the <b>EPISODE NUMBER</b> (e.g. "70" or "1-70"):`,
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
                    return bot.sendMessage(chatId, '⚠️ Please enter an episode number or type "skip".');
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
            await bot.sendMessage(chatId, '📸 Image received! Processing with centered text overlay...');
            try {
                const imageBuffer = await downloadImage(photo.file_id);
                const processedImage = await addTextToImage(imageBuffer, state.data.title, state.data.year, state.data.season, state.data.episode, state.data.seasonFormat);
                state.data.imageBuffer = imageBuffer; // Store original for collage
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
                    `✅ Image processed!\n\n` +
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
            await bot.sendMessage(chatId, '📝 Sending posts to selected channels...');

            try {
                // Send to all selected channels
                for (const channel of state.data.channels) {
                    await sendFinalPost(state.data, channel, chatId, true);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                await bot.sendMessage(chatId,
                    `✅ <b>All posts sent successfully!</b>\n\n` +
                    `📢 Posted to: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n` +
                    `📊 Auto-logged with images for daily/weekly reports\n` +
                    `🎨 Use /moviesreport, /seriesreport, or /animereport to see combined image collages!`,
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
        version: '10.0',
        channels: Object.keys(CHANNELS),
        features: [
            '✅ Any channel combination (no restrictions)',
            '✅ Combined image collages for daily reports',
            '✅ Weekly recap collages for each category',
            '✅ All post images automatically combined',
            '✅ Flexible Season & Episode formatting (ON IMAGE ONLY)',
            '✅ FULLY CENTERED TEXT OVERLAY with dark gradient background',
            '✅ Audio/Language selection (multiple)',
            '✅ Quality selection (multiple)',
            '✅ Genre selection (multiple)',
            '✅ Download + Website buttons (side by side)',
            '✅ Follow buttons for other channels',
            '✅ IN-MEMORY post tracking with image storage',
            '✅ Report commands with visual collages',
            '✅ Clickable hyperlinks in reports pointing to channel posts'
        ],
        reportCommands: {
            '/moviesreport': 'Last 7 days movies with daily collages + weekly recap',
            '/seriesreport': 'Last 7 days web series with daily collages + weekly recap',
            '/animereport': 'Last 7 days anime with daily collages + weekly recap',
            '/report': 'All three categories with collages',
            '/weeklyrecap': 'Get weekly recap collages for all categories'
        }
    });
});

app.listen(port, async () => {
    console.log(`\n✅ Bot v10.0 started on port ${port}`);
    console.log(`👤 Admin ID: ${ADMIN_USER_ID}`);
    console.log(`\n📢 Configured Channels:`);
    for (const [key, ch] of Object.entries(CHANNELS)) {
        console.log(`   • ${ch.title} (${key}): ${ch.id}`);
        try {
            const chat = await bot.getChat(ch.id);
            console.log(`     ✅ Access verified: ${chat.title}`);
        } catch (e) {
            console.log(`     ❌ Cannot access: ${e.message}`);
        }
    }
    console.log(`\n📊 REPORT COMMANDS WITH IMAGE COLLAGES:`);
    console.log(`   /moviesreport — Movies with daily & weekly combined images`);
    console.log(`   /seriesreport — Series with daily & weekly combined images`);
    console.log(`   /animereport  — Anime with daily & weekly combined images`);
    console.log(`   /report       — All three categories with collages`);
    console.log(`   /weeklyrecap  — Get weekly recap collages only`);
    console.log(`\n✨ NEW FEATURES:`);
    console.log(`   • Combined image collages for daily reports`);
    console.log(`   • Any channel combination allowed (no restrictions)`);
    console.log(`   • Weekly recap collages for each category`);
    console.log(`   • All post images stored and combined automatically`);
    console.log(`\n💡 Reports are stored IN-MEMORY with original images.`);
    console.log(`   Posts are auto-logged when you create them.`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup
process.on('exit', () => {
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    if (fs.existsSync(reportsDir)) fs.rmSync(reportsDir, { recursive: true, force: true });
});

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));