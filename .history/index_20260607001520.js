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

// Telegram photo constraints
const TELEGRAM_MAX_DIMENSION = 8192;   // px — hard limit per side
const TELEGRAM_MAX_FILE_BYTES = 9 * 1024 * 1024; // 9 MB safety margin (limit is 10 MB)
const COLLAGE_CELL_W = 320;            // fixed thumbnail cell width  (px)
const COLLAGE_CELL_H = 480;            // fixed thumbnail cell height (px)
const COLLAGE_GAP    = 8;              // gap between cells           (px)
const COLLAGE_COLS   = 3;              // columns per collage sheet
const COLLAGE_TITLE_H = 80;            // title bar height            (px)
const MAX_IMAGES_PER_COLLAGE = 12;     // max thumbnails per collage sheet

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
    return null; // ARCXZONE not tracked separately
};

// Save a post to persistent log with image saved to disk
// NOTE: We NEVER modify, overwrite, resize, rename, or delete saved images.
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
        // Save image to disk — original buffer, no modification whatsoever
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
            imagePath // Store path instead of buffer
        });

        savePostLog(); // Persist immediately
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

// Load image buffer from path (READ-ONLY — never modifies the file)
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
// COLLAGE HELPERS
//
// KEY FIXES for PHOTO_INVALID_DIMENSIONS:
//   1. All cells are resized to a FIXED size (COLLAGE_CELL_W × COLLAGE_CELL_H)
//      so the canvas dimensions are always deterministic and non-zero.
//   2. Canvas is created from a solid-colour PNG (not JPEG) then converted at
//      the very end — avoids Sharp create→JPEG pipeline quirks.
//   3. SVG overlay is drawn at the FINAL canvas size (including title bar),
//      not the intermediate base canvas size.
//   4. Collages are capped at MAX_IMAGES_PER_COLLAGE (12) per sheet; if there
//      are more images they are split into multiple sheets automatically.
//   5. Every Sharp pipeline ends with an explicit .jpeg({ quality: 88 }) and
//      the result is validated (length > 0) before returning.
//   6. Saved images are NEVER modified, overwritten, resized, renamed, or
//      deleted — we only READ them to build collage thumbnails in memory.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build ONE collage sheet from a slice of image buffers (max 12).
 * Returns a JPEG Buffer, or null on failure.
 *
 * @param {Buffer[]} imageBuffers - raw image buffers (already sliced to ≤12)
 * @param {string}   titleText   - text shown in the bottom bar
 * @param {number}   sheetIndex  - 1-based sheet number (shown in title when > 1)
 * @param {number}   totalSheets - total sheets for this collage series
 */
const buildCollageSheet = async (imageBuffers, titleText, sheetIndex, totalSheets) => {
    if (!imageBuffers || imageBuffers.length === 0) return null;

    try {
        const count = imageBuffers.length;
        const cols  = Math.min(COLLAGE_COLS, count);
        const rows  = Math.ceil(count / cols);

        const sheetW = cols * COLLAGE_CELL_W + (cols - 1) * COLLAGE_GAP;
        const sheetH = rows * COLLAGE_CELL_H + (rows - 1) * COLLAGE_GAP;
        const totalH = sheetH + COLLAGE_TITLE_H;

        // Safety check — dimensions must be valid
        if (sheetW <= 0 || totalH <= 0) {
            console.error('buildCollageSheet: computed invalid dimensions', { sheetW, totalH });
            return null;
        }

        // Clamp to Telegram's hard limit just in case
        if (sheetW > TELEGRAM_MAX_DIMENSION || totalH > TELEGRAM_MAX_DIMENSION) {
            console.error('buildCollageSheet: sheet exceeds Telegram dimension limit', { sheetW, totalH });
            return null;
        }

        // ── Step 1: resize every image to FIXED cell size (in-memory only, originals untouched)
        const cellBuffers = [];
        for (const buf of imageBuffers) {
            try {
                const cell = await sharp(buf)
                    .resize(COLLAGE_CELL_W, COLLAGE_CELL_H, { fit: 'cover', position: 'centre' })
                    .jpeg({ quality: 90 })
                    .toBuffer();
                cellBuffers.push(cell);
            } catch (e) {
                console.error('buildCollageSheet: failed to resize cell image:', e.message);
                // Push a black placeholder so the grid stays complete
                const placeholder = await sharp({
                    create: {
                        width: COLLAGE_CELL_W,
                        height: COLLAGE_CELL_H,
                        channels: 3,
                        background: { r: 30, g: 30, b: 30 }
                    }
                }).jpeg({ quality: 85 }).toBuffer();
                cellBuffers.push(placeholder);
            }
        }

        // ── Step 2: build composite list for the image grid area
        const composites = cellBuffers.map((buf, i) => {
            const row = Math.floor(i / cols);
            const col = i % cols;
            return {
                input: buf,
                top:  row * (COLLAGE_CELL_H + COLLAGE_GAP),
                left: col * (COLLAGE_CELL_W + COLLAGE_GAP)
            };
        });

        // ── Step 3: create the base grid canvas (PNG intermediate for reliability)
        const gridCanvas = await sharp({
            create: {
                width:    sheetW,
                height:   sheetH,
                channels: 3,
                background: { r: 10, g: 10, b: 10 }
            }
        })
            .composite(composites)
            .png()            // PNG intermediate — avoids Sharp create→JPEG artefacts
            .toBuffer();

        // ── Step 4: extend canvas downward to add the title bar
        const extendedCanvas = await sharp(gridCanvas)
            .extend({
                top:    0,
                bottom: COLLAGE_TITLE_H,
                left:   0,
                right:  0,
                background: { r: 13, g: 13, b: 13 }
            })
            .png()
            .toBuffer();

        // ── Step 5: build title label (append sheet number when there are multiple sheets)
        const displayTitle = totalSheets > 1
            ? `${titleText}  (${sheetIndex}/${totalSheets})`
            : titleText;

        // ── Step 6: overlay an SVG title bar drawn at the FULL final size
        const svgOverlay = Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}" height="${totalH}">
                <rect x="0" y="${sheetH}" width="${sheetW}" height="${COLLAGE_TITLE_H}"
                      fill="#0d0d0d"/>
                <text
                    x="${sheetW / 2}"
                    y="${sheetH + Math.round(COLLAGE_TITLE_H * 0.62)}"
                    font-family="Arial Black, Arial, sans-serif"
                    font-size="26"
                    fill="#FFFFFF"
                    text-anchor="middle"
                    font-weight="bold"
                >${escapeXml(displayTitle)}</text>
            </svg>`
        );

        const finalBuffer = await sharp(extendedCanvas)
            .composite([{ input: svgOverlay, blend: 'over' }])
            .jpeg({ quality: 88 })
            .toBuffer();

        if (!finalBuffer || finalBuffer.length === 0) {
            console.error('buildCollageSheet: Sharp returned empty buffer');
            return null;
        }

        if (finalBuffer.length > TELEGRAM_MAX_FILE_BYTES) {
            console.warn(`buildCollageSheet: sheet ${sheetIndex} is ${(finalBuffer.length / 1024 / 1024).toFixed(1)} MB — re-compressing at lower quality`);
            const recompressed = await sharp(finalBuffer).jpeg({ quality: 72 }).toBuffer();
            return recompressed;
        }

        return finalBuffer;
    } catch (err) {
        console.error('buildCollageSheet error:', err);
        return null;
    }
};

/**
 * Create one or more collage sheets from a list of posts.
 * Splits into multiple sheets of MAX_IMAGES_PER_COLLAGE each.
 * Returns an array of JPEG Buffers (may be empty).
 *
 * NOTE: Saved images on disk are READ-ONLY here — not modified, not deleted.
 *
 * @param {object[]} posts      - post objects with imagePath or imageBuffer
 * @param {string}   titleText  - base label for the collage
 * @returns {Buffer[]}
 */
const createImageCollages = async (posts, titleText) => {
    if (!posts || posts.length === 0) return [];

    // Load all image buffers (read-only access to saved files)
    const loadedBuffers = [];
    for (const post of posts) {
        let buf = null;
        if (post.imageBuffer) {
            buf = post.imageBuffer;
        } else if (post.imagePath) {
            buf = await loadImageBuffer(post.imagePath);
        }
        if (buf && buf.length > 0) {
            loadedBuffers.push(buf);
        } else {
            console.warn(`createImageCollages: could not load image for "${post.title}"`);
        }
    }

    if (loadedBuffers.length === 0) return [];

    // Split into chunks of MAX_IMAGES_PER_COLLAGE
    const chunks = [];
    for (let i = 0; i < loadedBuffers.length; i += MAX_IMAGES_PER_COLLAGE) {
        chunks.push(loadedBuffers.slice(i, i + MAX_IMAGES_PER_COLLAGE));
    }

    const totalSheets = chunks.length;
    const resultSheets = [];

    for (let idx = 0; idx < chunks.length; idx++) {
        console.log(`  Building collage sheet ${idx + 1}/${totalSheets} (${chunks[idx].length} images)…`);
        const sheet = await buildCollageSheet(chunks[idx], titleText, idx + 1, totalSheets);
        if (sheet) {
            resultSheets.push(sheet);
        } else {
            console.error(`  Sheet ${idx + 1} failed — skipping`);
        }
    }

    return resultSheets;
};

// Create combined weekly collage(s)
const createWeeklyCollages = async (category) => {
    const allPosts = getAllPostsLast7Days(category);
    if (allPosts.length === 0) return [];
    return await createImageCollages(allPosts, `${category} — Weekly Recap`);
};

// Create daily collage(s)
const createDailyCollages = async (posts, date) => {
    if (!posts || posts.length === 0) return [];
    const formattedDate = formatDateDisplay(date);
    return await createImageCollages(posts, formattedDate);
};

// Format date like "MAY 21, 2026"
const formatDateDisplay = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
        'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${months[parseInt(month) - 1]} ${parseInt(day)}, ${year}`;
};

/**
 * Send an array of collage sheets to a chat, each as a photo.
 * Handles temp file lifecycle cleanly.
 */
const sendCollageSheets = async (sheets, chatId, captionBase) => {
    if (!sheets || sheets.length === 0) return;

    for (let i = 0; i < sheets.length; i++) {
        const caption = sheets.length > 1
            ? `${captionBase} (${i + 1}/${sheets.length})`
            : captionBase;

        const tempPath = path.join(tempDir, `collage_${Date.now()}_${i}.jpg`);
        try {
            await fs.promises.writeFile(tempPath, sheets[i]);
            await bot.sendPhoto(chatId, tempPath, {
                caption,
                parse_mode: 'HTML'
            });
        } catch (e) {
            console.error(`sendCollageSheets: failed to send sheet ${i + 1}:`, e.message);
        } finally {
            await fs.promises.unlink(tempPath).catch(() => {});
        }

        // Small delay between photos to avoid hitting Telegram rate limits
        if (i < sheets.length - 1) {
            await new Promise(r => setTimeout(r, 600));
        }
    }
};

// Build the report message for a category with combined images
const buildReportMessage = async (category, chatId) => {
    const data = getReportData(category);
    const channelUsername = REPORT_CHANNEL_MAP[category];

    const categoryEmojis  = { MOVIES: '🎬', WEBSERIES: '📺', ANIME: '⛩️' };
    const categoryTitles  = { MOVIES: 'MOVIES UPDATED', WEBSERIES: 'SERIES UPDATED', ANIME: 'ANIME UPDATED' };

    const emoji    = categoryEmojis[category];
    const catTitle = categoryTitles[category];

    if (Object.keys(data).length === 0) {
        return `${emoji} <b>${catTitle}</b>\n\n<i>No posts in the last 7 days.</i>`;
    }

    let message = '';
    const sortedDates = Object.keys(data).sort((a, b) => b.localeCompare(a)); // newest first

    for (const dateStr of sortedDates) {
        const posts       = data[dateStr];
        const displayDate = formatDateDisplay(dateStr);

        message += `${emoji} <b>${catTitle}</b>\n`;
        message += `<b>ON ${displayDate}</b>\n\n`;

        posts.forEach((post, index) => {
            const postUrl     = `https://t.me/${channelUsername}/${post.messageId}`;
            const displayName = `${post.title} (${post.year})`;
            message += `${index + 1}. <a href="${postUrl}">${escapeHtml(displayName)}</a>\n`;
        });

        message += '\n';

        // Send daily collage(s) — may be multiple sheets if > 12 images
        const dailySheets = await createDailyCollages(posts, dateStr);
        if (dailySheets.length > 0 && chatId) {
            await sendCollageSheets(
                dailySheets,
                chatId,
                `📅 Daily Recap: ${displayDate}`
            );
            await new Promise(r => setTimeout(r, 500));
        }
    }

    // Send weekly collage(s) at the end — may be multiple sheets
    const weeklySheets = await createWeeklyCollages(category);
    if (weeklySheets.length > 0 && chatId) {
        await sendCollageSheets(
            weeklySheets,
            chatId,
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
    const file    = await bot.getFile(fileId);
    const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
    return new Promise((resolve, reject) => {
        const protocol = fileUrl.startsWith('https') ? https : http;
        protocol.get(fileUrl, (response) => {
            if (response.statusCode !== 200) {
                return reject(new Error(`Failed to download: ${response.statusCode}`));
            }
            const chunks = [];
            response.on('data',  (chunk) => chunks.push(chunk));
            response.on('end',   ()      => resolve(Buffer.concat(chunks)));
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

// Image processing — no modification; returns original buffer as-is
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

// --- SEND POST (without follow buttons) ---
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

    // Only Download and Website buttons — NO FOLLOW BUTTONS
    const inlineKeyboard = [
        [
            { text: '📥 Download', url: data.telegramLink },
            { text: '🌐 Website',  url: WEBSITE_URL }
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
            { text: 'S3 E70',                 callback_data: 'format_S{season} E{episode}' }
        ],
        [
            { text: 'S3 • Episodes 70',        callback_data: 'format_S{season} • Episodes {episode}' },
            { text: 'Season 3 (Episodes 70)',   callback_data: 'format_Season {season} (Episodes {episode})' }
        ],
        [
            { text: '📺 Season 3 | 🎬 Episodes 70', callback_data: 'format_📺 Season {season} | 🎬 Episodes {episode}' },
            { text: '✏️ Custom Format',              callback_data: 'format_custom' }
        ],
        [
            { text: '⏭️ Skip Season/Episode', callback_data: 'format_skip' }
        ]
    ];

    const message = `📺 <b>Select Season/Episode Display Format</b>\n\nChoose how you want season and episode to appear in the CAPTION:\n\nExample: Season 3, Episodes 70`;
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

    if (messageId) {
        await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    } else {
        await bot.sendMessage(chatId, message, opts);
    }
};

const showChannelSelection = async (chatId, selectedChannels = [], messageId = null) => {
    const channelOptions = [
        { text: `${selectedChannels.includes('ARCXZONE')  ? '✅' : '⬜'} ArcXzone (Main)`, callback_data: 'channel_ARCXZONE'  },
        { text: `${selectedChannels.includes('WEBSERIES') ? '✅' : '⬜'} Webseries`,        callback_data: 'channel_WEBSERIES' },
        { text: `${selectedChannels.includes('ANIME')     ? '✅' : '⬜'} Anime`,             callback_data: 'channel_ANIME'     },
        { text: `${selectedChannels.includes('MOVIES')    ? '✅' : '⬜'} Movies`,            callback_data: 'channel_MOVIES'    }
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

    const message =
        `🎬 <b>Select Channels to Post To</b>\n\n` +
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
    const audioKeys   = Object.keys(AUDIO_OPTIONS);
    const keyboardRows = [];

    for (let i = 0; i < audioKeys.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, audioKeys.length); j++) {
            const audioKey   = audioKeys[j];
            const isSelected = selectedAudios.includes(audioKey);
            row.push({
                text:          `${isSelected ? '✅' : ''} ${AUDIO_OPTIONS[audioKey][2]}`,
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
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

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
            const quality    = QUALITY_PRESETS[j];
            const isSelected = selectedQualities.includes(quality);
            row.push({
                text:          `${isSelected ? '✅' : ''} ${quality}`,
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
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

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
            const genre      = GENRE_OPTIONS[j];
            const isSelected = selectedGenres.includes(genre);
            row.push({
                text:          `${isSelected ? '✅' : ''} ${genre}`,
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
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };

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
        '• 🔧 Fixed PHOTO_INVALID_DIMENSIONS — collage uses fixed cell sizes\n' +
        '• 🔧 PNG intermediate pipeline prevents Sharp JPEG canvas artefacts\n' +
        '• 🔧 SVG overlay drawn at correct final canvas size\n' +
        '• 🔧 Collage validates buffer length before sending\n' +
        '• 🔢 Auto-splits into multiple sheets when > 12 images\n' +
        '• 🖼️ Saved images are NEVER modified, overwritten, or deleted\n\n' +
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
        '<b>Post includes:</b>\n' +
        '• Multiple channel posting (any combination)\n' +
        '• Title & Year (left=label, right=monospace)\n' +
        '• Season & Episodes (in CAPTION only — not on image)\n' +
        '• Original images (no text overlay or dark shade)\n' +
        '• Audio / Language (multiple selection)\n' +
        '• Quality (multiple selection)\n' +
        '• Genres (multiple selection)\n' +
        '• Download + Website buttons only\n' +
        '• Auto-tracked with images for daily/weekly collages\n' +
        '• 💾 Data persists across bot restarts',
        { parse_mode: 'HTML' }
    );
});

bot.onText(/\/createpost/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized.');

    userStates[msg.from.id] = {
        step: STEPS.AWAITING_TYPE,
        data: {
            audio:    [],
            quality:  [],
            genres:   [],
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
        const weeklySheets = await createWeeklyCollages(cat);
        if (weeklySheets.length > 0) {
            await sendCollageSheets(
                weeklySheets,
                chatId,
                `📊 <b>WEEKLY RECAP — ${cat}</b>\n\nAll updates from the last 7 days combined into one collage.`
            );
        } else {
            await bot.sendMessage(chatId, `ℹ️ No posts found for ${cat} in the last 7 days.`, { parse_mode: 'HTML' });
        }
        await new Promise(r => setTimeout(r, 1000));
    }

    await bot.sendMessage(chatId,
        '✅ Weekly recap completed! Use /moviesreport, /seriesreport, or /animereport for detailed daily breakdowns.',
        { parse_mode: 'HTML' }
    );
});

bot.onText(/\/report/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId    = msg.chat.id;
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
    const msgId  = query.message.message_id;
    const data   = query.data;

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
            state.data.season       = null;
            state.data.episode      = null;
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
    const text   = msg.text;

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
        state.data.seasonFormat          = text.trim();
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
        state.data.customAudio          = text.trim();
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
        state.data.genres                = text.split(',').map(g => g.trim()).filter(Boolean);
        state.data._awaitingCustomGenre  = false;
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
                state.data.season  = null;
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
            await bot.sendMessage(chatId, '📸 Image received! Processing (original size, no overlay)...');
            try {
                const imageBuffer    = await downloadImage(photo.file_id);
                const processedImage = await processImage(imageBuffer);
                state.data.imageBuffer    = imageBuffer;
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
                    `🖼️ Images are original (no text overlay or dark shade)\n` +
                    `📝 Season & Episode info appears in CAPTION only`,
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
        status:   'running',
        bot:      'ArcXzone Post Creator Bot',
        version:  '13.0',
        channels: Object.keys(CHANNELS),
        fixes: [
            '✅ FIX 1: PHOTO_INVALID_DIMENSIONS — fixed-size cells, PNG intermediate pipeline',
            '✅ FIX 2: SVG overlay drawn at correct final canvas dimensions',
            '✅ FIX 3: Buffer length validated before sending; re-compressed if > 9 MB',
            '✅ FIX 4: Auto-splits into multiple collage sheets when > 12 images',
            '✅ FIX 5: Saved images are NEVER modified, overwritten, resized, renamed, or deleted',
            '✅ FIX 6: All other features from v12.0 preserved unchanged'
        ],
        collageConfig: {
            cellWidth:         COLLAGE_CELL_W,
            cellHeight:        COLLAGE_CELL_H,
            columns:           COLLAGE_COLS,
            maxImagesPerSheet: MAX_IMAGES_PER_COLLAGE,
            maxDimension:      TELEGRAM_MAX_DIMENSION,
            maxFileSizeMB:     TELEGRAM_MAX_FILE_BYTES / 1024 / 1024
        },
        features: [
            '✅ Any channel combination (no restrictions)',
            '✅ Combined image collages for daily reports',
            '✅ Weekly recap collages for each category',
            '✅ Auto-split into multiple sheets when > 12 images',
            '✅ ORIGINAL IMAGES — no text overlay or dark shade',
            '✅ Season & Episode info in CAPTION only',
            '✅ Download + Website buttons only',
            '✅ Audio/Language selection (multiple)',
            '✅ Quality selection (multiple)',
            '✅ Genre selection (multiple)',
            '✅ PERSISTENT post tracking (JSON file on disk)',
            '✅ Report commands with visual collages',
            '✅ Clickable hyperlinks in reports'
        ],
        reportCommands: {
            '/moviesreport': 'Last 7 days movies with daily collages + weekly recap',
            '/seriesreport': 'Last 7 days web series with daily collages + weekly recap',
            '/animereport':  'Last 7 days anime with daily collages + weekly recap',
            '/report':       'All three categories with collages',
            '/weeklyrecap':  'Weekly recap collages for all categories'
        }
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
    console.log(`\n🔧 FIXES IN v13.0:`);
    console.log(`   FIX 1: PHOTO_INVALID_DIMENSIONS — cells resized to fixed ${COLLAGE_CELL_W}×${COLLAGE_CELL_H}px`);
    console.log(`   FIX 2: PNG intermediate step prevents Sharp create→JPEG dimension artefacts`);
    console.log(`   FIX 3: SVG overlay uses full canvas height (grid + title bar)`);
    console.log(`   FIX 4: Buffer validated; re-compressed if > ${TELEGRAM_MAX_FILE_BYTES / 1024 / 1024} MB`);
    console.log(`   FIX 5: Auto-split into sheets of ${MAX_IMAGES_PER_COLLAGE} when total images exceed limit`);
    console.log(`   FIX 6: Saved images NEVER modified/overwritten/resized/renamed/deleted`);
    console.log(`\n📊 REPORT COMMANDS WITH IMAGE COLLAGES:`);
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
    if (fs.existsSync(tempDir))    fs.rmSync(tempDir,    { recursive: true, force: true });
    if (fs.existsSync(reportsDir)) fs.rmSync(reportsDir, { recursive: true, force: true });
});

bot.on('polling_error',       (error) => console.error('Polling error:',       error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));