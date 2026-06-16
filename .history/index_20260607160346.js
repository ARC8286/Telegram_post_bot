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

// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE SETTINGS
// FIX: Telegram sendPhoto limits:
//   • Max width or height: 10000px
//   • Sum of width + height must be ≤ 10000px
//   • Recommended safe: keep total dimensions well within limit
//
// Strategy:
//   • Each cell = 400×560px (portrait, good for movie/series posters)
//   • Max 12 images per collage (3 cols × 4 rows)
//   • If more than 12 images → split into multiple collages
//   • Max collage size: 3×400 + 2×10 gap = 1220px wide
//                       4×560 + 3×10 gap + 80 titleBar ≈ 2390px tall
//   • 1220 + 2390 = 3610 — well within Telegram's 10000 limit ✅
// ─────────────────────────────────────────────────────────────────────────────
const COLLAGE_CELL_W = 400;   // Fixed cell width
const COLLAGE_CELL_H = 560;   // Fixed cell height
const COLLAGE_COLS   = 3;     // Max columns
const COLLAGE_GAP    = 10;    // Gap between cells
const COLLAGE_MAX_PER_PAGE = 12; // Max images per collage (3×4 grid)
const COLLAGE_TITLE_BAR_H = 80;  // Title bar height

// Create temp directory
const tempDir = path.join(__dirname, 'temp_images');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

// Create reports directory for combined images
const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir);

// ─────────────────────────────────────────────────────────────────────────────
// PERSISTENT POST LOG (JSON file on disk so data survives restarts)
// File: postlog.json
// Structure: { "YYYY-MM-DD": { MOVIES: [...], WEBSERIES: [...], ANIME: [...] } }
// Each entry: { title, year, messageId, channelType, imagePath }
// ─────────────────────────────────────────────────────────────────────────────
const POST_LOG_FILE = path.join(__dirname, 'postlog.json');
const IMAGES_DIR = path.join(__dirname, 'post_images');

// Create images directory for persistent image storage
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR);

// Load postLog from disk on startup
let postLog = {};
const loadPostLog = () => {
    try {
        if (fs.existsSync(POST_LOG_FILE)) {
            const raw = fs.readFileSync(POST_LOG_FILE, 'utf-8');
            postLog = JSON.parse(raw);
            console.log(`📂 Loaded post log from disk. Dates found: ${Object.keys(postLog).join(', ') || 'none'}`);
        } else {
            postLog = {};
            console.log('📂 No existing post log found. Starting fresh.');
        }
    } catch (e) {
        console.error('❌ Failed to load post log:', e.message);
        postLog = {};
    }
};

// Save postLog to disk (call after every modification)
const savePostLog = () => {
    try {
        fs.writeFileSync(POST_LOG_FILE, JSON.stringify(postLog, null, 2), 'utf-8');
    } catch (e) {
        console.error('❌ Failed to save post log:', e.message);
    }
};

// Load on startup
loadPostLog();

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
    return null;
};

// Save a post to persistent log with image saved to disk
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
        // Save image to disk
        const imageFilename = `${category}_${today}_${Date.now()}.jpg`;
        const imagePath = path.join(IMAGES_DIR, imageFilename);
        try {
            await fs.promises.writeFile(imagePath, imageBuffer);
        } catch (e) {
            console.error('Failed to save post image:', e.message);
        }

        postLog[today][category].push({
            title,
            year,
            messageId,
            channelType,
            imagePath
        });

        savePostLog();
    }
};

const getTodayString = () => {
    const now = new Date();
    return now.toISOString().split('T')[0];
};

// Get posts for a given category in the last 7 days, grouped by date
const getReportData = (category) => {
    const result = {};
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

// Load image buffer from path
const loadImageBuffer = async (imagePath) => {
    try {
        if (imagePath && fs.existsSync(imagePath)) {
            return await fs.promises.readFile(imagePath);
        }
    } catch (e) {
        console.error('Failed to load image:', e.message);
    }
    return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// FIX: createSingleCollage — builds ONE collage from up to COLLAGE_MAX_PER_PAGE images
//
// KEY FIXES for PHOTO_INVALID_DIMENSIONS:
//   1. Each image is RESIZED to fixed COLLAGE_CELL_W × COLLAGE_CELL_H
//      so the collage has predictable, safe dimensions.
//   2. Collage canvas dimensions are computed BEFORE Sharp create call.
//   3. SVG overlay uses the actual canvas size — no mismatches.
//   4. Final JPEG is re-compressed so file size stays manageable.
//   5. Max 12 images per page → max canvas ≈ 1220×2390px (safe for Telegram).
// ─────────────────────────────────────────────────────────────────────────────
const createSingleCollage = async (imageBufs, titleText) => {
    if (!imageBufs || imageBufs.length === 0) return null;

    try {
        const count = imageBufs.length;
        const cols  = Math.min(COLLAGE_COLS, count);
        const rows  = Math.ceil(count / cols);

        // Canvas size (images only, no title bar yet)
        const canvasW = cols * COLLAGE_CELL_W + (cols - 1) * COLLAGE_GAP;
        const canvasH = rows * COLLAGE_CELL_H + (rows - 1) * COLLAGE_GAP;

        // Resize all images to exact cell dimensions
        const resizedBufs = await Promise.all(
            imageBufs.map(buf =>
                sharp(buf)
                    .resize(COLLAGE_CELL_W, COLLAGE_CELL_H, { fit: 'cover', position: 'centre' })
                    .jpeg({ quality: 90 })
                    .toBuffer()
            )
        );

        // Build composite list
        const composites = resizedBufs.map((buf, i) => {
            const row = Math.floor(i / cols);
            const col = i % cols;
            return {
                input: buf,
                top:  row * (COLLAGE_CELL_H + COLLAGE_GAP),
                left: col * (COLLAGE_CELL_W + COLLAGE_GAP)
            };
        });

        // Step 1: Create base canvas with all images
        const baseCanvas = await sharp({
            create: {
                width:    canvasW,
                height:   canvasH,
                channels: 3,
                background: { r: 15, g: 15, b: 15 }
            }
        })
        .composite(composites)
        .jpeg({ quality: 90 })
        .toBuffer();

        // Step 2: Extend canvas by COLLAGE_TITLE_BAR_H at the bottom for title
        const totalH = canvasH + COLLAGE_TITLE_BAR_H;

        // SVG title bar — must match the FULL image dimensions (canvasW × totalH)
        const safeTitleText = escapeXml(titleText);
        const svgOverlay = Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasW}" height="${totalH}">
                <rect x="0" y="${canvasH}" width="${canvasW}" height="${COLLAGE_TITLE_BAR_H}"
                      fill="#0d0d0d"/>
                <text
                    x="${canvasW / 2}"
                    y="${canvasH + Math.floor(COLLAGE_TITLE_BAR_H / 2) + 12}"
                    font-family="Arial Black, Arial, sans-serif"
                    font-size="30"
                    fill="#FFFFFF"
                    text-anchor="middle"
                    font-weight="bold">${safeTitleText}</text>
            </svg>`
        );

        // Step 3: Extend base canvas downward then overlay SVG title
        const finalCollage = await sharp(baseCanvas)
            .extend({
                top:    0,
                bottom: COLLAGE_TITLE_BAR_H,
                left:   0,
                right:  0,
                background: { r: 13, g: 13, b: 13 }
            })
            .composite([{ input: svgOverlay, blend: 'over', top: 0, left: 0 }])
            .jpeg({ quality: 88 })
            .toBuffer();

        console.log(`✅ Collage created: ${canvasW}×${totalH}px, ${count} images, "${titleText}"`);
        return finalCollage;

    } catch (error) {
        console.error('❌ Error creating collage:', error.message);
        return null;
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// createImageCollage — splits posts into pages of COLLAGE_MAX_PER_PAGE,
// returns array of Buffers (one per page / collage image)
// ─────────────────────────────────────────────────────────────────────────────
const createImageCollage = async (posts, titleText) => {
    if (!posts || posts.length === 0) return [];

    // Load all image buffers
    const loadedImages = [];
    for (const post of posts) {
        let buf = null;
        if (post.imageBuffer) {
            buf = post.imageBuffer;
        } else if (post.imagePath) {
            buf = await loadImageBuffer(post.imagePath);
        }
        if (buf) loadedImages.push(buf);
    }

    if (loadedImages.length === 0) return [];

    // Split into pages of COLLAGE_MAX_PER_PAGE
    const pages = [];
    for (let i = 0; i < loadedImages.length; i += COLLAGE_MAX_PER_PAGE) {
        pages.push(loadedImages.slice(i, i + COLLAGE_MAX_PER_PAGE));
    }

    const collages = [];
    for (let p = 0; p < pages.length; p++) {
        const pageTitle = pages.length > 1
            ? `${titleText} (${p + 1}/${pages.length})`
            : titleText;
        const collage = await createSingleCollage(pages[p], pageTitle);
        if (collage) collages.push(collage);
    }

    return collages;
};

// ─────────────────────────────────────────────────────────────────────────────
// Send collages to chat (handles multiple pages automatically)
// ─────────────────────────────────────────────────────────────────────────────
const sendCollages = async (chatId, collages, captionText, parseMode = 'HTML') => {
    for (let i = 0; i < collages.length; i++) {
        const tempPath = path.join(tempDir, `collage_${Date.now()}_${i}.jpg`);
        try {
            await fs.promises.writeFile(tempPath, collages[i]);
            const caption = collages.length > 1
                ? `${captionText} (${i + 1}/${collages.length})`
                : captionText;
            await bot.sendPhoto(chatId, tempPath, { caption, parse_mode: parseMode });
            await new Promise(r => setTimeout(r, 500));
        } catch (e) {
            console.error(`❌ Failed to send collage page ${i + 1}:`, e.message);
        } finally {
            await fs.promises.unlink(tempPath).catch(() => {});
        }
    }
};

// Create combined weekly collage (returns array of Buffers)
const createWeeklyCollage = async (category) => {
    const allPosts = getAllPostsLast7Days(category);
    if (allPosts.length === 0) return [];
    return await createImageCollage(allPosts, `${category} — Weekly Recap`);
};

// Create daily collage (returns array of Buffers)
const createDailyCollage = async (posts, date) => {
    if (!posts || posts.length === 0) return [];
    const formattedDate = formatDateDisplay(date);
    return await createImageCollage(posts, formattedDate);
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

    const categoryEmojis = { MOVIES: '🎬', WEBSERIES: '📺', ANIME: '⛩️' };
    const categoryTitles = { MOVIES: 'MOVIES UPDATED', WEBSERIES: 'SERIES UPDATED', ANIME: 'ANIME UPDATED' };

    const emoji = categoryEmojis[category];
    const catTitle = categoryTitles[category];

    if (Object.keys(data).length === 0) {
        return `${emoji} <b>${catTitle}</b>\n\n<i>No posts in the last 7 days.</i>`;
    }

    let message = '';
    const sortedDates = Object.keys(data).sort((a, b) => b.localeCompare(a));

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

        // Send daily collage(s)
        const dailyCollages = await createDailyCollage(posts, dateStr);
        if (dailyCollages.length > 0 && chatId) {
            await sendCollages(
                chatId,
                dailyCollages,
                `📅 Daily Recap: ${displayDate}`
            );
            await new Promise(r => setTimeout(r, 500));
        }
    }

    // Send weekly collage(s) at the end
    const weeklyCollages = await createWeeklyCollage(category);
    if (weeklyCollages.length > 0 && chatId) {
        await sendCollages(
            chatId,
            weeklyCollages,
            `📊 ${emoji} <b>WEEKLY RECAP — ${category}</b>\n\nAll updates from the last 7 days combined.`
        );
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

// Initialize Express and Bot
const app = express();
const port = process.env.PORT || 3001;

const bot = new TelegramBot(BOT_TOKEN, {
    polling: true,
    request: { timeout: 30000 }
});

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

// Image processing — no modification, return original
const processImage = async (imageBuffer) => {
    return imageBuffer;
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

// ─────────────────────────────────────────────────────────────────────────────
// BUILD CAPTION
// Left side = normal HTML text, Right side = <code> for dark monospace background
// ─────────────────────────────────────────────────────────────────────────────
const buildPostCaption = (data, channelType) => {
    const titleLine = `🎬 <b>${escapeHtml(data.title)}</b>  <code>(${escapeHtml(data.year)})</code>\n`;

    let seasonEpisodeLine = '';
    if (data.season && data.episode && data.seasonFormat) {
        const seasonEpisodeText = formatSeasonEpisode(data.season, data.episode, data.seasonFormat);
        seasonEpisodeLine = `⇒ <b>Season/Ep:</b>  <code>${escapeHtml(seasonEpisodeText)}</code>\n`;
    } else if (data.season && data.episode) {
        seasonEpisodeLine = `⇒ <b>Season/Ep:</b>  <code>S${escapeHtml(data.season)} • E${escapeHtml(data.episode)}</code>\n`;
    } else if (data.season) {
        const seasonText = data.season.includes(',') ? `Seasons ${data.season}` : `Season ${data.season}`;
        seasonEpisodeLine = `⇒ <b>Season:</b>  <code>${escapeHtml(seasonText)}</code>\n`;
    } else if (data.episode) {
        seasonEpisodeLine = `⇒ <b>Episodes:</b>  <code>${escapeHtml(data.episode)}</code>\n`;
    }

    let audioLine = '';
    if (data.audio && data.audio.length > 0 && data.audio[0] !== 'NOT_SPECIFIED') {
        const audioNames = data.audio.map(audioKey => {
            const audioDetails = AUDIO_OPTIONS[audioKey];
            return audioDetails ? audioDetails[0] : audioKey;
        });
        audioLine = `⇒ <b>Audio:</b>  <code>${escapeHtml(audioNames.join(', '))}</code>\n`;
    } else if (data.customAudio) {
        audioLine = `⇒ <b>Audio:</b>  <code>${escapeHtml(data.customAudio)}</code>\n`;
    }

    let qualityLine = '';
    if (data.quality && data.quality.length > 0) {
        qualityLine = `⇒ <b>Quality:</b>  <code>${escapeHtml(data.quality.join(', '))}</code>\n`;
    }

    let genresLine = '';
    if (data.genres && data.genres.length > 0) {
        genresLine = `⇒ <b>Genres:</b>  <code>${escapeHtml(data.genres.join(', '))}</code>\n`;
    }

    return (
        titleLine +
        `${seasonEpisodeLine}${audioLine}${qualityLine}${genresLine}` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📥 <b>Download Now!</b>`
    ).trim();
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

    const inlineKeyboard = [
        [
            { text: '📥 Download', url: data.telegramLink },
            { text: '🌐 Website', url: WEBSITE_URL }
        ]
    ];

    let tempFilePath = null;
    try {
        const imageToSend = data.processedImage || data.imageBuffer;
        tempFilePath = await saveTempImage(imageToSend);

        const result = await bot.sendPhoto(targetChannel.id.toString(), tempFilePath, {
            caption,
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: inlineKeyboard }
        });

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
            if (data.season && data.episode && data.seasonFormat) {
                const seasonEpisodeText = formatSeasonEpisode(data.season, data.episode, data.seasonFormat);
                extraInfo = `\n📺 ${seasonEpisodeText} (in caption)`;
            } else if (data.season && data.episode) {
                extraInfo = `\n📺 Season ${data.season} | Episodes ${data.episode} (in caption)`;
            } else if (data.season) {
                const seasonText = data.season.includes(',') ? `Seasons ${data.season}` : `Season ${data.season}`;
                extraInfo = `\n📺 ${seasonText} (in caption)`;
            } else if (data.episode) {
                extraInfo = `\n📺 Episodes ${data.episode} (in caption)`;
            }

            await bot.sendMessage(chatId,
                `✅ <b>POST SENT SUCCESSFULLY!</b>\n\n` +
                `📌 Title: ${escapeHtml(data.title)}\n` +
                `📅 Year: ${data.year}${extraInfo}\n` +
                `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                `🎭 Genres: ${data.genres && data.genres.length ? escapeHtml(data.genres.join(', ')) : 'Not specified'}\n` +
                `📢 Channel: ${targetChannel.title}\n` +
                `🔘 Buttons: Download + Website only\n` +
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

    const message = `📺 <b>Select Season/Episode Display Format</b>\n\nChoose how you want season and episode to appear in the CAPTION:\n\nExample: Season 3, Episodes 70`;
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
        '🎬 <b>ArcXzone Post Creator Bot v13.0</b>\n\n' +
        '<b>✨ FIXES IN v13.0:</b>\n' +
        '• 🔧 Fixed PHOTO_INVALID_DIMENSIONS error\n' +
        '• 🖼️ All images resized to fixed 400×560px cells in collage\n' +
        '• 📄 Max 12 images per collage (auto multi-page if more)\n' +
        '• 📐 Safe collage dimensions always within Telegram limits\n' +
        '• 💾 Persistent report data (survives restarts!)\n' +
        '• 🎨 Caption: Labels on left, values in dark monospace\n\n' +
        '<b>Post Commands:</b>\n' +
        '/createpost — Create a new post\n' +
        '/cancel — Cancel current post\n\n' +
        '<b>Report Commands:</b>\n' +
        '/moviesreport — Last 7 days movies with image collages\n' +
        '/seriesreport — Last 7 days web series with image collages\n' +
        '/animereport — Last 7 days anime with image collages\n' +
        '/weeklyrecap — Weekly recap collages for all categories\n' +
        '/report — All three categories combined\n\n' +
        '<b>Utility Commands:</b>\n' +
        '/channels — List configured channels\n' +
        '/verify — Verify channel access\n\n' +
        '<b>Collage Info:</b>\n' +
        '• Each cell: 400×560px (portrait)\n' +
        '• Max 12 images per collage\n' +
        '• Auto splits into multiple collages if >12 images\n' +
        '• Safe dimensions for Telegram (never exceeds limits)',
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
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/seriesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating series report with combined images...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('WEBSERIES', chatId);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/animereport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating anime report with combined images...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('ANIME', chatId);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/weeklyrecap/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;

    await bot.sendMessage(chatId, '📊 Generating complete weekly recap with combined images...', { parse_mode: 'HTML' });

    const categories = ['MOVIES', 'WEBSERIES', 'ANIME'];
    for (const cat of categories) {
        const weeklyCollages = await createWeeklyCollage(cat);
        if (weeklyCollages.length > 0) {
            await sendCollages(
                chatId,
                weeklyCollages,
                `📊 <b>WEEKLY RECAP — ${cat}</b>\n\nAll updates from the last 7 days combined into one collage.`
            );
            await new Promise(r => setTimeout(r, 1000));
        } else {
            await bot.sendMessage(chatId, `ℹ️ No posts found for ${cat} in the last 7 days.`, { parse_mode: 'HTML' });
        }
    }

    await bot.sendMessage(chatId, '✅ Weekly recap completed! Use /moviesreport, /seriesreport, or /animereport for detailed daily breakdowns.', { parse_mode: 'HTML' });
});

bot.onText(/\/report/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    const categories = ['MOVIES', 'WEBSERIES', 'ANIME'];
    for (const cat of categories) {
        await bot.sendMessage(chatId, `📊 Generating ${cat} report...`, { parse_mode: 'HTML' });
        const message = await buildReportMessage(cat, chatId);
        await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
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

    // ── CHANNEL SELECTION ──
    if (data.startsWith('channel_') && state.step === STEPS.AWAITING_TYPE) {
        const channel = data.replace('channel_', '');
        if (!state.data.channels) state.data.channels = [];

        const index = state.data.channels.indexOf(channel);
        if (index > -1) {
            state.data.channels.splice(index, 1);
            bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} removed` });
        } else {
            if (state.data.channels.length < 4) {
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
            await showAudioSelection(chatId, [], null);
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
        await showQualitySelection(chatId, [], null);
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
        await showGenreSelection(chatId, [], null);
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
            await bot.sendMessage(chatId, '📸 Image received! Processing...');
            try {
                const imageBuffer = await downloadImage(photo.file_id);
                const processedImage = await processImage(imageBuffer);
                state.data.imageBuffer = imageBuffer;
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
                if (state.data.season && state.data.episode && state.data.seasonFormat) {
                    const seasonEpisodeText = formatSeasonEpisode(state.data.season, state.data.episode, state.data.seasonFormat);
                    seasonEpisodeInfo = `\n📺 ${seasonEpisodeText} (in caption)`;
                } else if (state.data.season && state.data.episode) {
                    seasonEpisodeInfo = `\n📺 Season ${state.data.season} | Episodes ${state.data.episode} (in caption)`;
                } else if (state.data.season) {
                    const seasonText = state.data.season.includes(',') ? `Seasons ${state.data.season}` : `Season ${state.data.season}`;
                    seasonEpisodeInfo = `\n📺 ${seasonText} (in caption)`;
                } else if (state.data.episode) {
                    seasonEpisodeInfo = `\n📺 Episodes ${state.data.episode} (in caption)`;
                }

                await bot.sendMessage(chatId,
                    `✅ Image ready!\n\n` +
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
                for (const channel of state.data.channels) {
                    await sendFinalPost(state.data, channel, chatId, true);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                await bot.sendMessage(chatId,
                    `✅ <b>All posts sent successfully!</b>\n\n` +
                    `📢 Posted to: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n` +
                    `📊 Auto-logged with images for daily/weekly reports\n` +
                    `💾 Data saved to disk — survives bot restarts!\n` +
                    `🎨 Use /moviesreport, /seriesreport, or /animereport to see combined image collages!\n` +
                    `📄 If >12 images in weekly recap, auto-splits into multiple collage pages`,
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
        version: '13.0',
        channels: Object.keys(CHANNELS),
        fixes: [
            '✅ FIX 1: PHOTO_INVALID_DIMENSIONS resolved — fixed cell size 400×560px',
            '✅ FIX 2: Max 12 images per collage, auto multi-page if more',
            '✅ FIX 3: Collage dimensions always safe for Telegram limits',
            '✅ FIX 4: Persistent postlog.json + post_images/ for data survival',
            '✅ FIX 5: Caption labels on left (bold), values on right (dark monospace)',
        ],
        collageSettings: {
            cellWidth: COLLAGE_CELL_W,
            cellHeight: COLLAGE_CELL_H,
            maxCols: COLLAGE_COLS,
            gap: COLLAGE_GAP,
            maxPerPage: COLLAGE_MAX_PER_PAGE,
            titleBarHeight: COLLAGE_TITLE_BAR_H,
            maxCollageWidth: `${COLLAGE_COLS * COLLAGE_CELL_W + (COLLAGE_COLS - 1) * COLLAGE_GAP}px`,
            maxCollageHeight: `${4 * COLLAGE_CELL_H + 3 * COLLAGE_GAP + COLLAGE_TITLE_BAR_H}px`
        },
        features: [
            '✅ Any channel combination (no restrictions)',
            '✅ Combined image collages for daily reports',
            '✅ Weekly recap collages for each category',
            '✅ Auto multi-page collages for >12 images',
            '✅ ORIGINAL POST IMAGES — no text overlay',
            '✅ Season & Episode info in CAPTION only',
            '✅ Download + Website buttons only',
            '✅ Audio/Language selection (multiple)',
            '✅ Quality selection (multiple)',
            '✅ Genre selection (multiple)',
            '✅ PERSISTENT post tracking (JSON file on disk)',
        ]
    });
});

app.listen(port, async () => {
    console.log(`\n✅ Bot v13.0 started on port ${port}`);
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
    console.log(`\n🔧 FIXES APPLIED IN v13.0:`);
    console.log(`   FIX 1: PHOTO_INVALID_DIMENSIONS — images resized to fixed ${COLLAGE_CELL_W}×${COLLAGE_CELL_H}px cells`);
    console.log(`   FIX 2: Max ${COLLAGE_MAX_PER_PAGE} images per collage — auto splits if more`);
    console.log(`   FIX 3: Collage canvas dimensions pre-calculated — no Sharp dimension mismatch`);
    console.log(`   FIX 4: Persistent postlog.json + post_images/ folder`);
    console.log(`   FIX 5: Caption uses <code> tags for dark monospace on right-side values`);
    console.log(`\n📐 COLLAGE DIMENSIONS (safe for Telegram):`);
    console.log(`   Cell size: ${COLLAGE_CELL_W}×${COLLAGE_CELL_H}px`);
    console.log(`   Max grid: ${COLLAGE_COLS} cols × 4 rows`);
    console.log(`   Max collage width:  ${COLLAGE_COLS * COLLAGE_CELL_W + (COLLAGE_COLS - 1) * COLLAGE_GAP}px`);
    console.log(`   Max collage height: ${4 * COLLAGE_CELL_H + 3 * COLLAGE_GAP + COLLAGE_TITLE_BAR_H}px`);
    console.log(`   (Telegram limit: max dimension 10000px, sum ≤ 10000px) ✅`);
    console.log(`\n📊 REPORT COMMANDS:`);
    console.log(`   /moviesreport — Movies with daily & weekly combined images`);
    console.log(`   /seriesreport — Series with daily & weekly combined images`);
    console.log(`   /animereport  — Anime with daily & weekly combined images`);
    console.log(`   /report       — All three categories with collages`);
    console.log(`   /weeklyrecap  — Weekly recap collages only`);
    console.log(`\n💾 PERSISTENCE:`);
    console.log(`   Post log: ${POST_LOG_FILE}`);
    console.log(`   Images:   ${IMAGES_DIR}`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup temp dir only (NOT post_images or postlog.json — those are persistent!)
process.on('exit', () => {
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    if (fs.existsSync(reportsDir)) fs.rmSync(reportsDir, { recursive: true, force: true });
});

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));