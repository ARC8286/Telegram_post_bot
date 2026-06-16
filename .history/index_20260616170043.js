// --- REQUIRED DEPENDENCIES ---
// npm install express node-telegram-bot-api sharp dotenv

require('dotenv').config();
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// --- CONFIGURATION FROM .env ---
const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_USER_ID = parseInt(process.env.ADMIN_USER_ID);
const WEBSITE_URL = process.env.WEBSITE_URL;
const PORT = process.env.PORT || 3001;

const CHANNELS = {
    WEBSERIES: { 
        id: process.env.CHANNEL_WEBSERIES_ID, 
        title: 'Webseries', 
        username: `@${process.env.CHANNEL_WEBSERIES_USERNAME}` 
    },
    ANIME: { 
        id: process.env.CHANNEL_ANIME_ID, 
        title: 'Anime', 
        username: `@${process.env.CHANNEL_ANIME_USERNAME}` 
    },
    MOVIES: { 
        id: process.env.CHANNEL_MOVIES_ID, 
        title: 'Movies', 
        username: `@${process.env.CHANNEL_MOVIES_USERNAME}` 
    },
    ARCXZONE: { 
        id: process.env.CHANNEL_ARCXZONE_ID, 
        title: 'ArcXzone', 
        username: `@${process.env.CHANNEL_ARCXZONE_USERNAME}` 
    }
};

const CHANNEL_USERNAMES = {
    WEBSERIES: process.env.CHANNEL_WEBSERIES_USERNAME,
    ANIME: process.env.CHANNEL_ANIME_USERNAME,
    MOVIES: process.env.CHANNEL_MOVIES_USERNAME,
    ARCXZONE: process.env.CHANNEL_ARCXZONE_USERNAME
};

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
    ARCXZONE: { channels: [] }
};

const AUDIO_OPTIONS = {
    'ENGLISH':    ['English',        'Original',           '🇬🇧 English'],
    'HINDI':      ['Hindi',          'हिंदी',             '🇮🇳 Hindi'],
    'TAMIL':      ['Tamil',          'தமிழ்',             '🇮🇳 Tamil'],
    'TELUGU':     ['Telugu',         'తెలుగు',            '🇮🇳 Telugu'],
    'MALAYALAM':  ['Malayalam',      'മലയാളം',            '🇮🇳 Malayalam'],
    'KANNADA':    ['Kannada',        'ಕನ್ನಡ',             '🇮🇳 Kannada'],
    'BENGALI':    ['Bengali',        'বাংলা',             '🇮🇳 Bengali'],
    'MARATHI':    ['Marathi',        'मराठी',             '🇮🇳 Marathi'],
    'JAPANESE':   ['Japanese',       '日本語',             '🇯🇵 Japanese'],
    'KOREAN':     ['Korean',         '한국어',             '🇰🇷 Korean'],
    'SPANISH':    ['Spanish',        'Español',            '🇪🇸 Spanish'],
    'FRENCH':     ['French',         'Français',           '🇫🇷 French'],
    'GERMAN':     ['German',         'Deutsch',            '🇩🇪 German'],
    'ITALIAN':    ['Italian',        'Italiano',           '🇮🇹 Italian'],
    'PORTUGUESE': ['Portuguese',     'Português',          '🇵🇹 Portuguese'],
    'RUSSIAN':    ['Russian',        'Русский',            '🇷🇺 Russian'],
    'CHINESE':    ['Chinese',        '中文',               '🇨🇳 Chinese'],
    'THAI':       ['Thai',           'ไทย',               '🇹🇭 Thai'],
    'INDONESIAN': ['Indonesian',     'Bahasa Indonesia',   '🇮🇩 Indonesian'],
    'VIETNAMESE': ['Vietnamese',     'Tiếng Việt',         '🇻🇳 Vietnamese'],
    'ARABIC':     ['Arabic',         'العربية',            '🇸🇦 Arabic'],
    'TURKISH':    ['Turkish',        'Türkçe',             '🇹🇷 Turkish'],
    'POLISH':     ['Polish',         'Polski',             '🇵🇱 Polish'],
    'DUTCH':      ['Dutch',          'Nederlands',         '🇳🇱 Dutch'],
    'SWEDISH':    ['Swedish',        'Svenska',            '🇸🇪 Swedish'],
    'MULTI_AUDIO':['Multi Audio',    'Multiple Languages', '🎵 Multi Audio'],
    'HINDI_ENG':  ['Hindi & English','Dual Audio',         '🇮🇳🇬🇧 Hindi & English'],
    'DOLBY':      ['Dolby Audio',    'Dolby Atmos',        '🎧 Dolby Audio'],
    'AAC':        ['AAC',            'AAC 5.1',            '🎵 AAC'],
    'FLAC':       ['FLAC',           'Lossless',           '🎵 FLAC']
};

const QUALITY_PRESETS = [
    '480p', '720p', '1080p',
    '480p, 720p', '720p, 1080p', '480p, 720p, 1080p',
    '4K (2160p)', '1080p (4K HDR)'
];

const GENRE_OPTIONS = [
    'Action','Comedy','Drama','Thriller','Horror','Romance',
    'Sci-Fi','Fantasy','Adventure','Animation','Documentary',
    'Crime','Mystery','Biography','History','Sport','Musical',
    'Family','War','Western','Supernatural','Psychological',
    'Political','Dystopian','Cyberpunk','Psychological Thriller','School'
];

// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE LAYOUT CONSTANTS  (matches the reference image exactly)
//
// Reference image measured:  2560 × 1974 px
//   Grid area:   2560 × 1914  (3 cols × 4 rows, no gaps)
//   Bottom bar:  2560 ×   60  (pure black, centered white text)
//   Cell size:    853 ×  478  (16:9 landscape, cells flush — zero gap)
//
// We output at half scale to stay well inside Telegram's 10 MB / 8192 px limits:
//   Output cell:  640 × 360  (16:9, half of ~1280 × 720)
//   3 cols → canvas width  = 1920
//   4 rows → grid height   = 1440
//   Bottom bar             =   50
//   Total canvas           = 1920 × 1490
// ─────────────────────────────────────────────────────────────────────────────
const COLS                  = 3;
const ROWS                  = 4;
const MAX_PER_SHEET         = COLS * ROWS;   // 12
const CELL_W                = 640;           // px  (16:9 landscape)
const CELL_H                = 360;           // px
const CELL_GAP              = 0;             // zero gap — cells are flush
const BOTTOM_BAR_H          = 50;            // px
const CANVAS_W              = COLS * CELL_W; // 1920
const CANVAS_GRID_H         = ROWS * CELL_H; // 1440
const CANVAS_TOTAL_H        = CANVAS_GRID_H + BOTTOM_BAR_H; // 1490

// Badge constants (drawn via SVG overlay, proportional to CELL_W)
const BADGE_X               = 14;   // from cell left edge
const BADGE_Y               = 14;   // from cell top edge
const BADGE_CIRCLE_R        = 14;   // radius of the ⊗ circle
const BADGE_FONT_SIZE        = 22;   // "ArcXzone" text size
const BADGE_PURPLE          = '#7B2FBE'; // circle stroke + "Xzone" text
const BADGE_TEXT_WHITE      = '#FFFFFF'; // "Arc" text color

// Bottom bar label
const BOTTOM_LABEL_FONT_SIZE = 22;
const BOTTOM_LABEL_COLOR    = '#FFFFFF';
const BOTTOM_BAR_BG         = '#0a0a0a';

// Telegram hard limits
const TG_MAX_SIDE           = 8192;
const TG_MAX_BYTES          = 9 * 1024 * 1024; // 9 MB safety margin

// ─────────────────────────────────────────────────────────────────────────────
// DIRECTORY SETUP
// ─────────────────────────────────────────────────────────────────────────────
const tempDir    = path.join(__dirname, 'temp_images');
const reportsDir = path.join(__dirname, 'reports');
const IMAGES_DIR = path.join(__dirname, 'post_images');

for (const d of [tempDir, reportsDir, IMAGES_DIR]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d);
}

// ─────────────────────────────────────────────────────────────────────────────
// PERSISTENT POST LOG
// ─────────────────────────────────────────────────────────────────────────────
const POST_LOG_FILE = path.join(__dirname, 'postlog.json');
let postLog = {};

const loadPostLog = () => {
    try {
        if (fs.existsSync(POST_LOG_FILE)) {
            postLog = JSON.parse(fs.readFileSync(POST_LOG_FILE, 'utf-8'));
            console.log(`📂 Post log loaded. Dates: ${Object.keys(postLog).join(', ') || 'none'}`);
        } else {
            postLog = {};
            console.log('📂 No post log found. Starting fresh.');
        }
    } catch (e) {
        console.error('❌ Failed to load post log:', e.message);
        postLog = {};
    }
};

const savePostLog = () => {
    try {
        fs.writeFileSync(POST_LOG_FILE, JSON.stringify(postLog, null, 2), 'utf-8');
    } catch (e) {
        console.error('❌ Failed to save post log:', e.message);
    }
};

loadPostLog();

const REPORT_CHANNEL_MAP = {
    MOVIES:    'ArcXzone_MovieVault',
    WEBSERIES: 'ArcXzone_SeriesHub',
    ANIME:     'ArcXzone_Animeverse'
};

const getCategoryForChannel = (channelType) => {
    if (['MOVIES','WEBSERIES','ANIME'].includes(channelType)) return channelType;
    return null;
};

const getTodayString = () => new Date().toISOString().split('T')[0];

// Save post image — ORIGINAL buffer written once, NEVER modified/overwritten/resized/renamed/deleted
const logPost = async (title, year, messageId, channelType, imageBuffer) => {
    const category = getCategoryForChannel(channelType);
    if (!category) return;

    const today = getTodayString();
    if (!postLog[today]) postLog[today] = { MOVIES: [], WEBSERIES: [], ANIME: [] };

    const exists = postLog[today][category].some(p => p.title === title && p.year === year);
    if (!exists) {
        const imageFilename = `${category}_${today}_${Date.now()}.jpg`;
        const imagePath = path.join(IMAGES_DIR, imageFilename);
        try {
            await fs.promises.writeFile(imagePath, imageBuffer); // write once, never touched again
        } catch (e) {
            console.error('Failed to save post image:', e.message);
        }
        postLog[today][category].push({ title, year, messageId, channelType, imagePath });
        savePostLog();
    }
};

const getReportData = (category) => {
    const result = {};
    const now = new Date();
    for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        if (postLog[dateStr]?.[category]?.length > 0) {
            result[dateStr] = postLog[dateStr][category];
        }
    }
    return result;
};

const getAllPostsLast7Days = (category) => {
    const all = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        if (postLog[dateStr]?.[category]) all.push(...postLog[dateStr][category]);
    }
    return all;
};

// Read-only image loader — never modifies the file
const loadImageBuffer = async (imagePath) => {
    try {
        if (imagePath && fs.existsSync(imagePath)) return await fs.promises.readFile(imagePath);
    } catch (e) {
        console.error('Failed to load image:', e.message);
    }
    return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE ENGINE
//
// Produces collage sheet(s) that exactly match the reference image:
//   • 3-column × 4-row grid of 16:9 landscape cells
//   • Zero gap between cells (flush)
//   • ArcXzone badge (purple ⊗ circle + "Arc"white+"Xzone"purple text) top-left every cell
//   • Pure black bottom bar with centered white label
//   • Auto-splits into multiple sheets when > 12 images
//   • Saved images on disk are READ-ONLY — never modified, overwritten,
//     resized, renamed, or deleted
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build the SVG badge overlay for a single cell.
 * Coordinates are relative to the cell's top-left corner.
 * Drawn entirely in memory — the source image file is never touched.
 */
const buildBadgeSVG = (cellX, cellY) => {
    const cx = cellX + BADGE_X + BADGE_CIRCLE_R;          // circle centre X
    const cy = cellY + BADGE_Y + BADGE_CIRCLE_R;          // circle centre Y
    const textX = cx + BADGE_CIRCLE_R + 8;                // "Arc" text start X
    const textY = cy + BADGE_FONT_SIZE * 0.35;            // vertical centre

    // "Arc" width is approximately 3 chars × ~13px ≈ 39px at font-size 22
    const arcTextW = Math.round(BADGE_FONT_SIZE * 1.75);  // approx pixel width of "Arc"
    const xzoneX   = textX + arcTextW;

    return (
        // Semi-transparent dark rectangle behind badge for legibility on any background
        `<rect x="${cellX + BADGE_X - 4}" y="${cellY + BADGE_Y - 4}" ` +
            `width="${BADGE_CIRCLE_R * 2 + arcTextW + BADGE_FONT_SIZE * 3 + 20}" ` +
            `height="${BADGE_CIRCLE_R * 2 + 8}" ` +
            `rx="4" fill="rgba(0,0,0,0.45)"/>` +
        // Outer circle (stroke only)
        `<circle cx="${cx}" cy="${cy}" r="${BADGE_CIRCLE_R}" ` +
            `stroke="${BADGE_PURPLE}" stroke-width="2.2" fill="none"/>` +
        // Inner X — two diagonal lines
        `<line x1="${cx - BADGE_CIRCLE_R * 0.45}" y1="${cy - BADGE_CIRCLE_R * 0.45}" ` +
              `x2="${cx + BADGE_CIRCLE_R * 0.45}" y2="${cy + BADGE_CIRCLE_R * 0.45}" ` +
              `stroke="${BADGE_PURPLE}" stroke-width="2.2" stroke-linecap="round"/>` +
        `<line x1="${cx + BADGE_CIRCLE_R * 0.45}" y1="${cy - BADGE_CIRCLE_R * 0.45}" ` +
              `x2="${cx - BADGE_CIRCLE_R * 0.45}" y2="${cy + BADGE_CIRCLE_R * 0.45}" ` +
              `stroke="${BADGE_PURPLE}" stroke-width="2.2" stroke-linecap="round"/>` +
        // "Arc" in white
        `<text x="${textX}" y="${textY}" ` +
              `font-family="Arial, Helvetica, sans-serif" font-size="${BADGE_FONT_SIZE}" ` +
              `font-weight="bold" fill="${BADGE_TEXT_WHITE}"` +
              ` letter-spacing="0">Arc</text>` +
        // "Xzone" in purple
        `<text x="${xzoneX}" y="${textY}" ` +
              `font-family="Arial, Helvetica, sans-serif" font-size="${BADGE_FONT_SIZE}" ` +
              `font-weight="bold" fill="${BADGE_PURPLE}"` +
              ` letter-spacing="0">Xzone</text>`
    );
};

/**
 * Build ONE collage sheet from a slice of ≤12 image buffers.
 *
 * Pipeline (Sharp):
 *   1. Resize each source buffer to CELL_W × CELL_H (in-memory only; source file untouched)
 *   2. Create a black PNG canvas of CANVAS_W × CANVAS_TOTAL_H
 *   3. Composite all cell thumbnails at their grid positions
 *   4. Composite one full-canvas SVG overlay (all badges + bottom bar label)
 *   5. Convert to JPEG
 *
 * @param {Buffer[]} imageBuffers  — ≤12 raw image buffers
 * @param {string}   labelText     — text shown in the bottom bar
 * @param {number}   sheetIdx      — 1-based sheet index
 * @param {number}   totalSheets   — total sheets in this series
 * @returns {Buffer|null}
 */
const buildCollageSheet = async (imageBuffers, labelText, sheetIdx, totalSheets) => {
    if (!imageBuffers || imageBuffers.length === 0) return null;

    try {
        const count = imageBuffers.length;

        // How many rows does this sheet actually need?
        const usedRows = Math.ceil(count / COLS);
        const gridH    = usedRows * CELL_H;
        const totalH   = gridH + BOTTOM_BAR_H;
        const canvasW  = CANVAS_W;

        // ── Step 1: resize every image to fixed cell size (IN MEMORY — originals untouched)
        const cellBuffers = [];
        for (let i = 0; i < count; i++) {
            try {
                const cell = await sharp(imageBuffers[i])
                    .resize(CELL_W, CELL_H, { fit: 'cover', position: 'centre' })
                    .jpeg({ quality: 92 })
                    .toBuffer();
                cellBuffers.push(cell);
            } catch (e) {
                console.error(`  Cell ${i} resize failed:`, e.message, '— using placeholder');
                // Black placeholder — preserves grid layout if one image is corrupt
                const placeholder = await sharp({
                    create: { width: CELL_W, height: CELL_H, channels: 3, background: { r: 20, g: 20, b: 20 } }
                }).jpeg({ quality: 80 }).toBuffer();
                cellBuffers.push(placeholder);
            }
        }

        // ── Step 2: build composites list (cells positioned in grid)
        const composites = cellBuffers.map((buf, i) => ({
            input: buf,
            top:   Math.floor(i / COLS) * CELL_H,
            left:  (i % COLS) * CELL_W
        }));

        // ── Step 3: create base canvas (black PNG — PNG intermediate avoids Sharp JPEG artefacts)
        const baseCanvas = await sharp({
            create: { width: canvasW, height: totalH, channels: 3, background: { r: 10, g: 10, b: 10 } }
        })
        .png()
        .toBuffer();

        // ── Step 4: composite all cell images onto the black canvas
        const withCells = await sharp(baseCanvas)
            .composite(composites)
            .png()
            .toBuffer();

        // ── Step 5: build full-canvas SVG overlay (badges for every cell + bottom bar)
        //    SVG is sized to the FULL canvas (canvasW × totalH)
        const displayLabel = totalSheets > 1
            ? `${labelText}  (${sheetIdx}/${totalSheets})`
            : labelText;

        let svgBadges = '';
        for (let i = 0; i < count; i++) {
            const cellX = (i % COLS) * CELL_W;
            const cellY = Math.floor(i / COLS) * CELL_H;
            svgBadges += buildBadgeSVG(cellX, cellY);
        }

        const svgOverlay = Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasW}" height="${totalH}">` +
                // Bottom bar background
                `<rect x="0" y="${gridH}" width="${canvasW}" height="${BOTTOM_BAR_H}" fill="${BOTTOM_BAR_BG}"/>` +
                // Bottom bar label — centered, white, bold
                `<text ` +
                    `x="${canvasW / 2}" ` +
                    `y="${gridH + Math.round(BOTTOM_BAR_H * 0.63)}" ` +
                    `font-family="Arial Black, Arial, sans-serif" ` +
                    `font-size="${BOTTOM_LABEL_FONT_SIZE}" ` +
                    `font-weight="bold" ` +
                    `fill="${BOTTOM_LABEL_COLOR}" ` +
                    `text-anchor="middle" ` +
                    `letter-spacing="1"` +
                `>${escapeXml(displayLabel)}</text>` +
                // All cell badges
                svgBadges +
            `</svg>`
        );

        // ── Step 6: composite SVG overlay + convert to JPEG
        const finalBuffer = await sharp(withCells)
            .composite([{ input: svgOverlay, blend: 'over' }])
            .jpeg({ quality: 90 })
            .toBuffer();

        if (!finalBuffer || finalBuffer.length === 0) {
            console.error('  buildCollageSheet: Sharp returned empty buffer');
            return null;
        }

        // Re-compress if over Telegram limit
        if (finalBuffer.length > TG_MAX_BYTES) {
            console.warn(`  Sheet ${sheetIdx} is ${(finalBuffer.length/1024/1024).toFixed(1)} MB — re-compressing`);
            return await sharp(finalBuffer).jpeg({ quality: 72 }).toBuffer();
        }

        return finalBuffer;
    } catch (err) {
        console.error('buildCollageSheet error:', err);
        return null;
    }
};

/**
 * Create one or more collage sheets from a list of posts.
 * Automatically splits into multiple sheets when total > MAX_PER_SHEET (12).
 * Returns an array of JPEG Buffers.
 *
 * IMPORTANT: saved image files are NEVER modified, renamed, resized, or deleted.
 *            We only call fs.readFile() (read-only) on them.
 *
 * @param {object[]} posts      — post objects with .imagePath or .imageBuffer
 * @param {string}   labelText  — base label for the bottom bar
 * @returns {Buffer[]}
 */
const createImageCollages = async (posts, labelText) => {
    if (!posts || posts.length === 0) return [];

    // Load all image buffers (READ-ONLY from disk)
    const loadedBuffers = [];
    for (const post of posts) {
        let buf = post.imageBuffer || null;
        if (!buf && post.imagePath) buf = await loadImageBuffer(post.imagePath);
        if (buf && buf.length > 0) {
            loadedBuffers.push(buf);
        } else {
            console.warn(`  Could not load image for "${post.title}" — skipping`);
        }
    }

    if (loadedBuffers.length === 0) return [];

    // Chunk into groups of MAX_PER_SHEET
    const chunks = [];
    for (let i = 0; i < loadedBuffers.length; i += MAX_PER_SHEET) {
        chunks.push(loadedBuffers.slice(i, i + MAX_PER_SHEET));
    }

    const totalSheets = chunks.length;
    const results = [];

    for (let idx = 0; idx < chunks.length; idx++) {
        console.log(`  Building sheet ${idx + 1}/${totalSheets} (${chunks[idx].length} images)…`);
        const sheet = await buildCollageSheet(chunks[idx], labelText, idx + 1, totalSheets);
        if (sheet) results.push(sheet);
        else console.error(`  Sheet ${idx + 1} failed — skipping`);
    }

    return results;
};

const createWeeklyCollages = async (category) => {
    const posts = getAllPostsLast7Days(category);
    if (posts.length === 0) return [];
    return createImageCollages(posts, `${category} — Weekly Recap`);
};

const createDailyCollages = async (posts, date) => {
    if (!posts || posts.length === 0) return [];
    return createImageCollages(posts, formatDateDisplay(date));
};

const formatDateDisplay = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    return `${months[parseInt(month) - 1]} ${parseInt(day)}, ${year}`;
};

/**
 * Send an array of collage sheets to a Telegram chat.
 * Each sheet is written to a temp file, sent, then deleted.
 * Saved post_images files are NEVER touched here.
 */
const sendCollageSheets = async (sheets, chatId, captionBase) => {
    if (!sheets || sheets.length === 0) return;
    for (let i = 0; i < sheets.length; i++) {
        const caption  = sheets.length > 1 ? `${captionBase} (${i + 1}/${sheets.length})` : captionBase;
        const tempPath = path.join(tempDir, `collage_${Date.now()}_${i}.jpg`);
        try {
            await fs.promises.writeFile(tempPath, sheets[i]);
            await bot.sendPhoto(chatId, tempPath, { caption, parse_mode: 'HTML' });
        } catch (e) {
            console.error(`sendCollageSheets sheet ${i + 1} failed:`, e.message);
        } finally {
            await fs.promises.unlink(tempPath).catch(() => {});
        }
        if (i < sheets.length - 1) await new Promise(r => setTimeout(r, 600));
    }
};

// Build and send the full report message for a category
const buildReportMessage = async (category, chatId) => {
    const data           = getReportData(category);
    const channelUsername = REPORT_CHANNEL_MAP[category];
    const emojis  = { MOVIES: '🎬', WEBSERIES: '📺', ANIME: '⛩️' };
    const titles  = { MOVIES: 'MOVIES UPDATED', WEBSERIES: 'SERIES UPDATED', ANIME: 'ANIME UPDATED' };
    const emoji   = emojis[category];
    const catTitle = titles[category];

    if (Object.keys(data).length === 0) {
        return `${emoji} <b>${catTitle}</b>\n\n<i>No posts in the last 7 days.</i>`;
    }

    let message = '';
    const sortedDates = Object.keys(data).sort((a, b) => b.localeCompare(a));

    for (const dateStr of sortedDates) {
        const posts       = data[dateStr];
        const displayDate = formatDateDisplay(dateStr);

        message += `${emoji} <b>${catTitle}</b>\n<b>ON ${displayDate}</b>\n\n`;
        posts.forEach((post, index) => {
            const postUrl = `https://t.me/${channelUsername}/${post.messageId}`;
            message += `${index + 1}. <a href="${postUrl}">${escapeHtml(`${post.title} (${post.year})`)}</a>\n`;
        });
        message += '\n';

        const dailySheets = await createDailyCollages(posts, dateStr);
        if (dailySheets.length > 0 && chatId) {
            await sendCollageSheets(dailySheets, chatId, `📅 Daily Recap: ${displayDate}`);
            await new Promise(r => setTimeout(r, 500));
        }
    }

    const weeklySheets = await createWeeklyCollages(category);
    if (weeklySheets.length > 0 && chatId) {
        await sendCollageSheets(
            weeklySheets, chatId,
            `📊 ${emoji} <b>WEEKLY RECAP — ${category}</b>\n\nAll updates from the last 7 days combined.`
        );
    }

    return message.trim();
};

// ─────────────────────────────────────────────────────────────────────────────
// STATE MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────
const userStates = {};
const STEPS = {
    IDLE:                   'IDLE',
    AWAITING_TYPE:          'AWAITING_TYPE',
    AWAITING_TITLE:         'AWAITING_TITLE',
    AWAITING_YEAR:          'AWAITING_YEAR',
    AWAITING_SEASON_FORMAT: 'AWAITING_SEASON_FORMAT',
    AWAITING_SEASON:        'AWAITING_SEASON',
    AWAITING_EPISODE:       'AWAITING_EPISODE',
    AWAITING_AUDIO:         'AWAITING_AUDIO',
    AWAITING_QUALITY:       'AWAITING_QUALITY',
    AWAITING_GENRES:        'AWAITING_GENRES',
    AWAITING_IMAGE:         'AWAITING_IMAGE',
    AWAITING_TELEGRAM_LINK: 'AWAITING_TELEGRAM_LINK',
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPRESS + BOT INIT
// ─────────────────────────────────────────────────────────────────────────────
const app  = express();
const port = PORT;

const bot = new TelegramBot(BOT_TOKEN, {
    polling: true,
    request: { timeout: 30000 }
});

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const isAdmin = (userId) => userId === ADMIN_USER_ID;

function escapeXml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe).replace(/[<>&'"]/g, (c) => {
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
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const verifyChannelAccess = async (channelId) => {
    try {
        const chat = await bot.getChat(channelId);
        console.log(`✅ Verified: ${chat.title} (${channelId})`);
        return true;
    } catch (error) {
        console.error(`❌ Cannot access ${channelId}:`, error.message);
        return false;
    }
};

const downloadImage = async (fileId) => {
    const file    = await bot.getFile(fileId);
    const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
    return new Promise((resolve, reject) => {
        const protocol = fileUrl.startsWith('https') ? https : http;
        protocol.get(fileUrl, (res) => {
            if (res.statusCode !== 200) return reject(new Error(`Download failed: ${res.statusCode}`));
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end',  () => resolve(Buffer.concat(chunks)));
            res.on('error', reject);
        }).on('error', reject);
    });
};

const formatSeasonEpisode = (season, episode, format) => {
    if (!season && !episode) return '';
    if (season && episode) {
        let r = format.replace('{season}', season).replace('{episode}', episode);
        if (season.includes(',')) r = r.replace('Season', 'Seasons');
        return r;
    }
    if (season)  return season.includes(',') ? `Seasons ${season}` : `Season ${season}`;
    if (episode) return `Episodes ${episode}`;
    return '';
};

// processImage — returns original buffer unchanged
const processImage = async (imageBuffer) => imageBuffer;

const saveTempImage = async (imageBuffer) => {
    const fp = path.join(tempDir, `temp_${Date.now()}.jpg`);
    await fs.promises.writeFile(fp, imageBuffer);
    return fp;
};

const cleanupTempFile = async (fp) => {
    try { if (fp && fs.existsSync(fp)) await fs.promises.unlink(fp); } catch (e) {}
};

// ─────────────────────────────────────────────────────────────────────────────
// CAPTION BUILDER
// ─────────────────────────────────────────────────────────────────────────────
const buildPostCaption = (data) => {
    const titleLine = `🎬 <b>${escapeHtml(data.title)}</b>  <code>(${escapeHtml(data.year)})</code>\n`;

    let seLinea = '';
    if (data.season && data.episode && data.seasonFormat) {
        seLinea = `⇒ <b>Season/Ep:</b>  <code>${escapeHtml(formatSeasonEpisode(data.season, data.episode, data.seasonFormat))}</code>\n`;
    } else if (data.season && data.episode) {
        seLinea = `⇒ <b>Season/Ep:</b>  <code>S${escapeHtml(data.season)} • E${escapeHtml(data.episode)}</code>\n`;
    } else if (data.season) {
        seLinea = `⇒ <b>Season:</b>  <code>${escapeHtml(data.season.includes(',') ? `Seasons ${data.season}` : `Season ${data.season}`)}</code>\n`;
    } else if (data.episode) {
        seLinea = `⇒ <b>Episodes:</b>  <code>${escapeHtml(data.episode)}</code>\n`;
    }

    let audioLine = '';
    if (data.audio?.length > 0 && data.audio[0] !== 'NOT_SPECIFIED') {
        audioLine = `⇒ <b>Audio:</b>  <code>${escapeHtml(data.audio.map(k => AUDIO_OPTIONS[k]?.[0] || k).join(', '))}</code>\n`;
    } else if (data.customAudio) {
        audioLine = `⇒ <b>Audio:</b>  <code>${escapeHtml(data.customAudio)}</code>\n`;
    }

    const qualityLine = data.quality?.length > 0
        ? `⇒ <b>Quality:</b>  <code>${escapeHtml(data.quality.join(', '))}</code>\n` : '';

    const genresLine = data.genres?.length > 0
        ? `⇒ <b>Genres:</b>  <code>${escapeHtml(data.genres.join(', '))}</code>\n` : '';

    return (titleLine + seLinea + audioLine + qualityLine + genresLine +
            `━━━━━━━━━━━━━━━━━━━━━━\n📥 <b>Download Now!</b>`).trim();
};

// ─────────────────────────────────────────────────────────────────────────────
// SEND POST
// ─────────────────────────────────────────────────────────────────────────────
const sendFinalPost = async (data, type, chatId, isSecondary = false) => {
    const targetChannel = CHANNELS[type];
    if (!targetChannel) throw new Error(`Channel ${type} not found`);

    if (!await verifyChannelAccess(targetChannel.id)) {
        throw new Error(`Bot cannot access ${targetChannel.title}. Add as admin first.`);
    }

    const caption       = buildPostCaption(data);
    const inlineKeyboard = [[
        { text: '📥 Download', url: data.telegramLink },
        { text: '🌐 Website',  url: WEBSITE_URL }
    ]];

    let tempFilePath = null;
    try {
        tempFilePath = await saveTempImage(data.processedImage || data.imageBuffer);

        const result = await bot.sendPhoto(targetChannel.id.toString(), tempFilePath, {
            caption,
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: inlineKeyboard }
        });

        if (type !== 'ARCXZONE') {
            await logPost(data.title, data.year, result.message_id, type, data.imageBuffer);
        }

        if (!isSecondary) {
            const audioMsg   = data.audio?.length > 0 && data.audio[0] !== 'NOT_SPECIFIED'
                ? data.audio.map(k => AUDIO_OPTIONS[k]?.[0] || k).join(', ')
                : data.customAudio || 'Not specified';
            const qualityMsg = data.quality?.length > 0 ? data.quality.join(', ') : 'Not specified';

            let extraInfo = '';
            if (data.season && data.episode && data.seasonFormat) {
                extraInfo = `\n📺 ${formatSeasonEpisode(data.season, data.episode, data.seasonFormat)} (in caption)`;
            } else if (data.season && data.episode) {
                extraInfo = `\n📺 Season ${data.season} | Episodes ${data.episode} (in caption)`;
            } else if (data.season) {
                extraInfo = `\n📺 ${data.season.includes(',') ? 'Seasons' : 'Season'} ${data.season} (in caption)`;
            } else if (data.episode) {
                extraInfo = `\n📺 Episodes ${data.episode} (in caption)`;
            }

            await bot.sendMessage(chatId,
                `✅ <b>POST SENT SUCCESSFULLY!</b>\n\n` +
                `📌 Title: ${escapeHtml(data.title)}\n` +
                `📅 Year: ${data.year}${extraInfo}\n` +
                `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                `🎭 Genres: ${data.genres?.length ? escapeHtml(data.genres.join(', ')) : 'Not specified'}\n` +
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
            let msg = `❌ <b>Error sending post!</b>\n\n`;
            if (error.response?.body) {
                const { error_code, description } = error.response.body;
                if (error_code === 400 && description.includes('chat not found')) {
                    msg += `🔴 Chat Not Found (${targetChannel.id}) — make sure bot is admin.`;
                } else if (error_code === 403) {
                    msg += `🔴 Permission Denied — make bot an admin with post permissions.`;
                } else {
                    msg += `🔴 ${description || error.message}`;
                }
            } else {
                msg += `🔴 ${error.message}`;
            }
            await bot.sendMessage(chatId, msg, { parse_mode: 'HTML' });
        }
        throw error;
    } finally {
        if (tempFilePath) await cleanupTempFile(tempFilePath);
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// KEYBOARD BUILDERS
// ─────────────────────────────────────────────────────────────────────────────
const showSeasonFormatSelection = async (chatId, messageId = null) => {
    const keyboardRows = [
        [
            { text: 'Season 3 | Episodes 70',       callback_data: 'format_Season {season} | Episodes {episode}' },
            { text: 'S3 E70',                        callback_data: 'format_S{season} E{episode}' }
        ],
        [
            { text: 'S3 • Episodes 70',              callback_data: 'format_S{season} • Episodes {episode}' },
            { text: 'Season 3 (Episodes 70)',         callback_data: 'format_Season {season} (Episodes {episode})' }
        ],
        [
            { text: '📺 Season 3 | 🎬 Episodes 70', callback_data: 'format_📺 Season {season} | 🎬 Episodes {episode}' },
            { text: '✏️ Custom Format',              callback_data: 'format_custom' }
        ],
        [{ text: '⏭️ Skip Season/Episode',          callback_data: 'format_skip' }]
    ];

    const message = `📺 <b>Select Season/Episode Display Format</b>\n\nChoose how season/episode appear in the CAPTION:`;
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: keyboardRows } };
    if (messageId) await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    else await bot.sendMessage(chatId, message, opts);
};

const showChannelSelection = async (chatId, selectedChannels = [], messageId = null) => {
    const options = [
        { text: `${selectedChannels.includes('ARCXZONE')  ? '✅' : '⬜'} ArcXzone (Main)`, callback_data: 'channel_ARCXZONE'  },
        { text: `${selectedChannels.includes('WEBSERIES') ? '✅' : '⬜'} Webseries`,        callback_data: 'channel_WEBSERIES' },
        { text: `${selectedChannels.includes('ANIME')     ? '✅' : '⬜'} Anime`,             callback_data: 'channel_ANIME'     },
        { text: `${selectedChannels.includes('MOVIES')    ? '✅' : '⬜'} Movies`,            callback_data: 'channel_MOVIES'    }
    ];
    const rows = [];
    for (let i = 0; i < options.length; i += 2) rows.push(options.slice(i, i + 2));
    if (selectedChannels.length > 0) rows.push([{ text: `✅ Done (${selectedChannels.length} selected)`, callback_data: 'channels_done' }]);

    const message = `🎬 <b>Select Channels to Post To</b>\n\nSelect 1–4 channels:\n` +
        `${selectedChannels.length > 0 ? `\n<b>Selected:</b> ${selectedChannels.map(c => CHANNELS[c]?.title || c).join(', ')}` : ''}`;
    const opts = { parse_mode: 'HTML', reply_markup: { inline_keyboard: rows } };
    if (messageId) await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    else await bot.sendMessage(chatId, message, opts);
};

const showAudioSelection = async (chatId, selectedAudios = [], messageId = null) => {
    const keys = Object.keys(AUDIO_OPTIONS);
    const rows = [];
    for (let i = 0; i < keys.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, keys.length); j++) {
            const k = keys[j];
            row.push({ text: `${selectedAudios.includes(k) ? '✅' : ''} ${AUDIO_OPTIONS[k][2]}`, callback_data: `audio_${k}` });
        }
        rows.push(row);
    }
    rows.push([{ text: '✏️ Custom Audio/Language', callback_data: 'audio_custom' }]);
    rows.push(selectedAudios.length > 0
        ? [{ text: `✅ Done (${selectedAudios.length} selected)`, callback_data: 'audio_done' }]
        : [{ text: '⏭️ Skip', callback_data: 'audio_skip' }]);

    const selected = selectedAudios.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedAudios.map(a => AUDIO_OPTIONS[a]?.[0] || a).join(', '))}` : '';
    const message = `🎧 <b>Select Audio/Language (Multiple allowed)</b>\n\nTap to select:${selected}`;
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: rows } };
    if (messageId) await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    else await bot.sendMessage(chatId, message, opts);
};

const showQualitySelection = async (chatId, selectedQualities = [], messageId = null) => {
    const rows = [];
    for (let i = 0; i < QUALITY_PRESETS.length; i += 2) {
        const row = [];
        for (let j = i; j < Math.min(i + 2, QUALITY_PRESETS.length); j++) {
            const q = QUALITY_PRESETS[j];
            row.push({ text: `${selectedQualities.includes(q) ? '✅' : ''} ${q}`, callback_data: `quality_${q.replace(/\s/g,'_')}` });
        }
        rows.push(row);
    }
    rows.push([{ text: '✏️ Custom Quality', callback_data: 'quality_custom' }]);
    rows.push(selectedQualities.length > 0
        ? [{ text: `✅ Done (${selectedQualities.length} selected)`, callback_data: 'quality_done' }]
        : [{ text: '⏭️ Skip', callback_data: 'quality_skip' }]);

    const selected = selectedQualities.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedQualities.join(', '))}` : '';
    const message = `🎞️ <b>Select Quality (Multiple allowed)</b>\n\nTap to select:${selected}`;
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: rows } };
    if (messageId) await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    else await bot.sendMessage(chatId, message, opts);
};

const showGenreSelection = async (chatId, selectedGenres = [], messageId = null) => {
    const rows = [];
    for (let i = 0; i < GENRE_OPTIONS.length; i += 3) {
        const row = [];
        for (let j = i; j < Math.min(i + 3, GENRE_OPTIONS.length); j++) {
            const g = GENRE_OPTIONS[j];
            row.push({ text: `${selectedGenres.includes(g) ? '✅' : ''} ${g}`, callback_data: `genre_${g}` });
        }
        rows.push(row);
    }
    rows.push([{ text: '✏️ Custom Genres', callback_data: 'genre_custom' }]);
    rows.push(selectedGenres.length > 0
        ? [{ text: `✅ Done (${selectedGenres.length} selected)`, callback_data: 'genre_done' }]
        : [{ text: '⏭️ Skip', callback_data: 'genre_skip' }]);

    const selected = selectedGenres.length > 0
        ? `\n\n<b>Selected:</b> ${escapeHtml(selectedGenres.join(', '))}` : '';
    const message = `🎭 <b>Select Genres (Multiple allowed)</b>\n\nTap to select:${selected}`;
    const opts    = { parse_mode: 'HTML', reply_markup: { inline_keyboard: rows } };
    if (messageId) await bot.editMessageText(message, { chat_id: chatId, message_id: messageId, ...opts });
    else await bot.sendMessage(chatId, message, opts);
};

// ─────────────────────────────────────────────────────────────────────────────
// BOT COMMANDS
// ─────────────────────────────────────────────────────────────────────────────
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized access.');
    await bot.sendMessage(chatId,
        '🎬 <b>ArcXzone Post Creator Bot v13.0</b>\n\n' +
        '<b>✨ COLLAGE IN v13.0:</b>\n' +
        '• 🖼️ Exact reference layout: 3-col × 4-row, 16:9 landscape cells\n' +
        '• 🔲 Zero gap — cells are flush (no border between images)\n' +
        '• ⊗ ArcXzone badge (purple circle + Arc/Xzone text) top-left every cell\n' +
        '• ⬛ Pure black bottom bar with centered white label\n' +
        '• 🔢 Auto-splits into multiple sheets when > 12 images\n' +
        '• 🔧 Fixed PHOTO_INVALID_DIMENSIONS (PNG intermediate pipeline)\n' +
        '• 🖼️ Saved images NEVER modified/overwritten/resized/renamed/deleted\n\n' +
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
        '/verify — Verify channel access',
        { parse_mode: 'HTML' }
    );
});

bot.onText(/\/createpost/, async (msg) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '❌ Unauthorized.');
    userStates[msg.from.id] = { step: STEPS.AWAITING_TYPE, data: { audio: [], quality: [], genres: [], channels: [] } };
    await showChannelSelection(chatId);
});

bot.onText(/\/moviesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating movies report with image collages...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('MOVIES', chatId);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/seriesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating series report with image collages...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('WEBSERIES', chatId);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/animereport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating anime report with image collages...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('ANIME', chatId);
    await bot.sendMessage(chatId, message, { parse_mode: 'HTML', disable_web_page_preview: true });
});

bot.onText(/\/weeklyrecap/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating weekly recap collages...', { parse_mode: 'HTML' });
    for (const cat of ['MOVIES','WEBSERIES','ANIME']) {
        const sheets = await createWeeklyCollages(cat);
        if (sheets.length > 0) {
            await sendCollageSheets(sheets, chatId,
                `📊 <b>WEEKLY RECAP — ${cat}</b>\n\nAll updates from the last 7 days.`);
        } else {
            await bot.sendMessage(chatId, `ℹ️ No posts found for ${cat} in the last 7 days.`);
        }
        await new Promise(r => setTimeout(r, 1000));
    }
    await bot.sendMessage(chatId,
        '✅ Weekly recap done! Use /moviesreport, /seriesreport, or /animereport for daily breakdowns.',
        { parse_mode: 'HTML' }
    );
});

bot.onText(/\/report/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    for (const cat of ['MOVIES','WEBSERIES','ANIME']) {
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
        const fc = FOLLOW_CONFIG[key]?.channels || [];
        message += fc.length > 0 ? `   Follows: ${fc.map(f => f.title).join(', ')}\n\n` : `   Follows: None\n\n`;
    }
    message += '<i>Use /verify to check bot access</i>';
    bot.sendMessage(msg.chat.id, message, { parse_mode: 'HTML' });
});

bot.onText(/\/verify/, async (msg) => {
    if (!isAdmin(msg.from.id)) return;
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '🔍 Verifying channel access...');
    let results = '🔍 <b>Channel Access Verification:</b>\n\n';
    for (const [key, ch] of Object.entries(CHANNELS)) {
        try {
            const chat = await bot.getChat(ch.id);
            results += `✅ <b>${ch.title}</b>\n   ID: <code>${ch.id}</code>\n   Title: ${chat.title}\n\n`;
        } catch (e) {
            results += `❌ <b>${ch.title}</b>\n   ID: <code>${ch.id}</code>\n   Error: ${e.message}\n\n`;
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

// ─────────────────────────────────────────────────────────────────────────────
// CALLBACK HANDLER
// ─────────────────────────────────────────────────────────────────────────────
bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const userId = query.from.id;
    const msgId  = query.message.message_id;
    const data   = query.data;

    if (!isAdmin(userId)) return bot.answerCallbackQuery(query.id, { text: 'Unauthorized.' });

    const state = userStates[userId];
    if (!state || state.step === STEPS.IDLE) return bot.answerCallbackQuery(query.id, { text: 'Use /createpost to begin.' });

    // ── CHANNEL SELECTION ──
    if (data.startsWith('channel_') && state.step === STEPS.AWAITING_TYPE) {
        const channel = data.replace('channel_', '');
        if (!state.data.channels) state.data.channels = [];
        const idx = state.data.channels.indexOf(channel);
        if (idx > -1) {
            state.data.channels.splice(idx, 1);
            bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} removed` });
        } else if (state.data.channels.length < 4) {
            state.data.channels.push(channel);
            bot.answerCallbackQuery(query.id, { text: `${CHANNELS[channel]?.title || channel} added!` });
        } else {
            return bot.answerCallbackQuery(query.id, { text: 'Maximum 4 channels allowed!' });
        }
        await showChannelSelection(chatId, state.data.channels, msgId);
        return;
    }

    if (data === 'channels_done' && state.step === STEPS.AWAITING_TYPE) {
        if (!state.data.channels || state.data.channels.length === 0)
            return bot.answerCallbackQuery(query.id, { text: 'Please select at least one channel!' });
        state.step = STEPS.AWAITING_TITLE;
        await bot.editMessageText(
            `✅ Selected: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n\nSend the <b>TITLE</b> of the content:`,
            { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
        );
        return bot.answerCallbackQuery(query.id, { text: 'Channels selected!' });
    }

    // ── SEASON FORMAT ──
    if (data.startsWith('format_') && state.step === STEPS.AWAITING_SEASON_FORMAT) {
        if (data === 'format_skip') {
            state.data.season = state.data.episode = state.data.seasonFormat = null;
            state.step = STEPS.AWAITING_AUDIO;
            await showAudioSelection(chatId, [], null);
            return bot.answerCallbackQuery(query.id, { text: 'Season/Episode skipped!' });
        }
        if (data === 'format_custom') {
            state.data._awaitingCustomFormat = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Season/Episode Format</b>\n\nUse {season} and {episode} as placeholders.\n\nExamples:\n• "Season {season} | Episodes {episode}"\n• "S{season} - E{episode}"`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Enter custom format:' });
        }
        const format = data.replace('format_', '');
        state.data.seasonFormat = format;
        state.step = STEPS.AWAITING_SEASON;
        await bot.editMessageText(
            `✅ Format: ${format.replace('{season}','3').replace('{episode}','70')}\n\n📺 Send the <b>SEASON NUMBER</b> (e.g. "3" or "1,2,3"):`,
            { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
        );
        return bot.answerCallbackQuery(query.id, { text: 'Format selected!' });
    }

    // ── AUDIO ──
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
            return bot.answerCallbackQuery(query.id, { text: 'Audio done!' });
        }
        if (data === 'audio_custom') {
            state.data._awaitingCustomAudio = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Audio/Language</b>\n\nType the audio info (e.g. "Hindi & English (Dual Audio)"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Type audio info:' });
        }
        const audioKey = data.replace('audio_', '');
        if (AUDIO_OPTIONS[audioKey]) {
            if (!state.data.audio) state.data.audio = [];
            const idx = state.data.audio.indexOf(audioKey);
            if (idx > -1) { state.data.audio.splice(idx, 1); bot.answerCallbackQuery(query.id, { text: `${AUDIO_OPTIONS[audioKey][0]} removed` }); }
            else           { state.data.audio.push(audioKey); bot.answerCallbackQuery(query.id, { text: `${AUDIO_OPTIONS[audioKey][0]} added!` }); }
            await showAudioSelection(chatId, state.data.audio, msgId);
            return;
        }
    }

    // ── QUALITY ──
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
            return bot.answerCallbackQuery(query.id, { text: 'Quality done!' });
        }
        if (data === 'quality_custom') {
            state.data._awaitingCustomQuality = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Quality</b>\n\nType the quality (e.g. "480p, 720p, 1080p"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' }
            );
            return bot.answerCallbackQuery(query.id, { text: 'Type quality info:' });
        }
        const qv = data.replace('quality_', '').replace(/_/g,' ');
        if (QUALITY_PRESETS.includes(qv)) {
            if (!state.data.quality) state.data.quality = [];
            const idx = state.data.quality.indexOf(qv);
            if (idx > -1) { state.data.quality.splice(idx, 1); bot.answerCallbackQuery(query.id, { text: `${qv} removed` }); }
            else           { state.data.quality.push(qv);      bot.answerCallbackQuery(query.id, { text: `${qv} added!` }); }
            await showQualitySelection(chatId, state.data.quality, msgId);
            return;
        }
    }

    // ── GENRES ──
    if (data.startsWith('genre_') && state.step === STEPS.AWAITING_GENRES) {
        if (data === 'genre_skip') {
            state.data.genres = [];
            state.step = STEPS.AWAITING_IMAGE;
            await bot.editMessageText(`⏭️ Genres skipped.\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' });
            return bot.answerCallbackQuery(query.id, { text: 'Genres skipped!' });
        }
        if (data === 'genre_done') {
            state.step = STEPS.AWAITING_IMAGE;
            await bot.editMessageText(
                `✅ Genres: <b>${escapeHtml(state.data.genres.join(', '))}</b>\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' });
            return bot.answerCallbackQuery(query.id, { text: 'Genres saved!' });
        }
        if (data === 'genre_custom') {
            state.data._awaitingCustomGenre = true;
            await bot.editMessageText(
                `✏️ <b>Enter Custom Genres</b>\n\nType genres separated by commas (e.g. "Action, Comedy, Thriller"):`,
                { chat_id: chatId, message_id: msgId, parse_mode: 'HTML' });
            return bot.answerCallbackQuery(query.id, { text: 'Type genres:' });
        }
        const genre = data.replace('genre_', '');
        if (GENRE_OPTIONS.includes(genre)) {
            if (!state.data.genres) state.data.genres = [];
            const idx = state.data.genres.indexOf(genre);
            if (idx > -1) { state.data.genres.splice(idx, 1); bot.answerCallbackQuery(query.id, { text: `${genre} removed` }); }
            else           { state.data.genres.push(genre);    bot.answerCallbackQuery(query.id, { text: `${genre} added!` }); }
            await showGenreSelection(chatId, state.data.genres, msgId);
            return;
        }
    }

    bot.answerCallbackQuery(query.id);
});

// ─────────────────────────────────────────────────────────────────────────────
// TEXT MESSAGE HANDLER
// ─────────────────────────────────────────────────────────────────────────────
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text   = msg.text;

    if (text && text.startsWith('/')) return;
    if (!isAdmin(userId)) return;

    const state = userStates[userId];
    if (!state || state.step === STEPS.IDLE) return;

    // Custom format input
    if (state.data._awaitingCustomFormat) {
        if (!text?.trim()) return bot.sendMessage(chatId, '⚠️ Please enter a valid format.');
        if (!text.includes('{season}') && !text.includes('{episode}'))
            return bot.sendMessage(chatId, '⚠️ Format must include {season} and/or {episode}!');
        state.data.seasonFormat = text.trim();
        state.data._awaitingCustomFormat = false;
        state.step = STEPS.AWAITING_SEASON;
        await bot.sendMessage(chatId,
            `✅ Format: ${text.trim().replace('{season}','3').replace('{episode}','70')}\n\n📺 Send the <b>SEASON NUMBER</b>:`,
            { parse_mode: 'HTML' });
        return;
    }

    if (state.data._awaitingCustomAudio) {
        if (!text?.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid audio info.');
        state.data.customAudio = text.trim();
        state.data._awaitingCustomAudio = false;
        state.step = STEPS.AWAITING_QUALITY;
        await bot.sendMessage(chatId, `✅ Audio: <b>${escapeHtml(text.trim())}</b>`, { parse_mode: 'HTML' });
        await showQualitySelection(chatId, [], null);
        return;
    }

    if (state.data._awaitingCustomQuality) {
        if (!text?.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid quality info.');
        if (!state.data.quality) state.data.quality = [];
        state.data.quality.push(...text.split(',').map(q => q.trim()).filter(Boolean));
        state.data._awaitingCustomQuality = false;
        state.step = STEPS.AWAITING_GENRES;
        await bot.sendMessage(chatId, `✅ Quality: <b>${escapeHtml(state.data.quality.join(', '))}</b>`, { parse_mode: 'HTML' });
        await showGenreSelection(chatId, [], null);
        return;
    }

    if (state.data._awaitingCustomGenre) {
        if (!text?.trim()) return bot.sendMessage(chatId, '⚠️ Please enter valid genres.');
        state.data.genres = text.split(',').map(g => g.trim()).filter(Boolean);
        state.data._awaitingCustomGenre = false;
        state.step = STEPS.AWAITING_IMAGE;
        await bot.sendMessage(chatId,
            `✅ Genres: <b>${escapeHtml(state.data.genres.join(', '))}</b>\n\n🖼️ Now <b>SEND THE IMAGE</b> as a photo:`,
            { parse_mode: 'HTML' });
        return;
    }

    switch (state.step) {
        case STEPS.AWAITING_TITLE: {
            if (!text?.trim()) return bot.sendMessage(chatId, '⚠️ Please send a valid title.');
            state.data.title = text.trim();
            state.step = STEPS.AWAITING_YEAR;
            await bot.sendMessage(chatId,
                `✅ Title: <b>${escapeHtml(text.trim())}</b>\n\n📅 Send the <b>YEAR</b> (e.g. "2025"):`,
                { parse_mode: 'HTML' });
            break;
        }

        case STEPS.AWAITING_YEAR: {
            const year = text?.trim();
            if (!year || !/^\d{4}$/.test(year)) return bot.sendMessage(chatId, '⚠️ Please enter a valid 4-digit year.');
            state.data.year = year;
            const hasSeriesOrAnime = state.data.channels.some(c => c === 'WEBSERIES' || c === 'ANIME');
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
            if (text?.toLowerCase() === 'skip') {
                state.data.season = state.data.episode = null;
                state.step = STEPS.AWAITING_AUDIO;
                await showAudioSelection(chatId);
                break;
            }
            const season = text?.trim();
            if (!season) return bot.sendMessage(chatId, '⚠️ Please enter a season number or type "skip".');
            state.data.season = season;
            state.step = STEPS.AWAITING_EPISODE;
            await bot.sendMessage(chatId,
                `✅ Season: ${season}\n\n📺 Send the <b>EPISODE NUMBER</b> (e.g. "70" or "1-70"):`,
                { parse_mode: 'HTML' });
            break;
        }

        case STEPS.AWAITING_EPISODE: {
            if (text?.toLowerCase() !== 'skip') {
                const ep = text?.trim();
                if (!ep) return bot.sendMessage(chatId, '⚠️ Please enter episode number or type "skip".');
                state.data.episode = ep;
            } else {
                state.data.episode = null;
            }
            state.step = STEPS.AWAITING_AUDIO;
            await showAudioSelection(chatId);
            break;
        }

        case STEPS.AWAITING_IMAGE: {
            if (!msg.photo) return bot.sendMessage(chatId, '⚠️ Please send an <b>IMAGE</b> as a photo.', { parse_mode: 'HTML' });
            const photo = msg.photo[msg.photo.length - 1];
            await bot.sendMessage(chatId, '📸 Image received! Storing original...');
            try {
                const imageBuffer    = await downloadImage(photo.file_id);
                const processedImage = await processImage(imageBuffer);
                state.data.imageBuffer    = imageBuffer;
                state.data.processedImage = processedImage;
                state.step = STEPS.AWAITING_TELEGRAM_LINK;

                const audioMsg   = state.data.audio?.length > 0 && state.data.audio[0] !== 'NOT_SPECIFIED'
                    ? state.data.audio.map(k => AUDIO_OPTIONS[k]?.[0] || k).join(', ')
                    : state.data.customAudio || 'Not specified';
                const qualityMsg = state.data.quality?.length > 0 ? state.data.quality.join(', ') : 'Not specified';

                let seInfo = '';
                if (state.data.season && state.data.episode && state.data.seasonFormat)
                    seInfo = `\n📺 ${formatSeasonEpisode(state.data.season, state.data.episode, state.data.seasonFormat)} (in caption)`;
                else if (state.data.season && state.data.episode)
                    seInfo = `\n📺 Season ${state.data.season} | Episodes ${state.data.episode} (in caption)`;
                else if (state.data.season)
                    seInfo = `\n📺 ${state.data.season.includes(',') ? 'Seasons' : 'Season'} ${state.data.season} (in caption)`;
                else if (state.data.episode)
                    seInfo = `\n📺 Episodes ${state.data.episode} (in caption)`;

                await bot.sendMessage(chatId,
                    `✅ Image ready!\n\n` +
                    `📌 Title: ${escapeHtml(state.data.title)}${seInfo}\n` +
                    `📅 Year: ${state.data.year}\n` +
                    `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                    `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                    `🎭 Genres: ${state.data.genres?.length ? escapeHtml(state.data.genres.join(', ')) : 'Not specified'}\n\n` +
                    `📥 Now send the <b>TELEGRAM DOWNLOAD LINK</b>:`,
                    { parse_mode: 'HTML' });
            } catch (e) {
                console.error('Image processing error:', e);
                bot.sendMessage(chatId, `❌ Image processing failed: ${e.message}\n\nTry again.`);
            }
            break;
        }

        case STEPS.AWAITING_TELEGRAM_LINK: {
            if (!text?.startsWith('http')) return bot.sendMessage(chatId, '⚠️ Please send a valid URL (http:// or https://).');
            state.data.telegramLink = text;
            await bot.sendMessage(chatId, '📝 Sending posts to selected channels...');
            try {
                for (const channel of state.data.channels) {
                    await sendFinalPost(state.data, channel, chatId, true);
                    await new Promise(r => setTimeout(r, 1000));
                }
                await bot.sendMessage(chatId,
                    `✅ <b>All posts sent successfully!</b>\n\n` +
                    `📢 Posted to: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n` +
                    `📊 Auto-logged with images for daily/weekly collages\n` +
                    `💾 Data saved to disk — survives restarts!\n` +
                    `🎨 Use /moviesreport, /seriesreport, or /animereport to view collages!\n` +
                    `🖼️ Collages: 3-col × 4-row grid, 16:9 cells, ArcXzone badge, black bottom bar\n` +
                    `📝 Season & Episode in CAPTION only`,
                    { parse_mode: 'HTML' });
            } catch (e) {
                console.error('sendFinalPost error:', e);
                await bot.sendMessage(chatId, `❌ Some posts failed. Check logs.`);
            }
            delete userStates[userId];
            break;
        }

        default:
            bot.sendMessage(chatId, '❌ Something went wrong. Use /cancel and /createpost to restart.');
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// EXPRESS SERVER
// ─────────────────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        status:  'running',
        bot:     'ArcXzone Post Creator Bot',
        version: '13.0',
        collageLayout: {
            columns:           COLS,
            rows:              ROWS,
            maxImagesPerSheet: MAX_PER_SHEET,
            cellSize:          `${CELL_W}×${CELL_H}px (16:9 landscape)`,
            cellGap:           `${CELL_GAP}px (flush — zero gap)`,
            canvasSize:        `${CANVAS_W}×${CANVAS_TOTAL_H}px`,
            bottomBarHeight:   `${BOTTOM_BAR_H}px`,
            badge:             'Purple ⊗ circle + Arc(white)+Xzone(purple) — top-left each cell'
        },
        features: [
            '✅ Exact reference layout: 3×4 grid, 16:9 cells, flush (no gap)',
            '✅ ArcXzone badge on every cell (purple circle X + text)',
            '✅ Pure black bottom bar with centered white label',
            '✅ Auto-split into multiple sheets when > 12 images',
            '✅ Fixed PHOTO_INVALID_DIMENSIONS (PNG intermediate pipeline)',
            '✅ Saved images NEVER modified/overwritten/resized/renamed/deleted',
            '✅ Any channel combination (no restrictions)',
            '✅ Audio/Language selection (multiple)',
            '✅ Quality selection (multiple)',
            '✅ Genre selection (multiple)',
            '✅ PERSISTENT post tracking (postlog.json)',
            '✅ Clickable hyperlinks in reports'
        ],
        reportCommands: {
            '/moviesreport': 'Last 7 days movies with daily & weekly collages',
            '/seriesreport': 'Last 7 days series with daily & weekly collages',
            '/animereport':  'Last 7 days anime with daily & weekly collages',
            '/report':       'All three categories with collages',
            '/weeklyrecap':  'Weekly recap collages only'
        }
    });
});

app.listen(port, async () => {
    console.log(`\n✅ ArcXzone Bot v13.0 started on port ${port}`);
    console.log(`👤 Admin ID: ${ADMIN_USER_ID}`);
    console.log(`\n🖼️ COLLAGE LAYOUT:`);
    console.log(`   Grid:       ${COLS} cols × ${ROWS} rows = ${MAX_PER_SHEET} images max per sheet`);
    console.log(`   Cell size:  ${CELL_W}×${CELL_H}px (16:9 landscape)`);
    console.log(`   Gap:        ${CELL_GAP}px (flush — cells touch with no border)`);
    console.log(`   Canvas:     ${CANVAS_W}×${CANVAS_TOTAL_H}px`);
    console.log(`   Bottom bar: ${BOTTOM_BAR_H}px pure black`);
    console.log(`   Badge:      Purple ⊗ circle + Arc(white)+Xzone(purple) — top-left each cell`);
    console.log(`   Auto-split: YES — new sheet every ${MAX_PER_SHEET} images`);
    console.log(`\n📢 Channels:`);
    for (const [key, ch] of Object.entries(CHANNELS)) {
        console.log(`   • ${ch.title} (${key}): ${ch.id}`);
        try {
            const chat = await bot.getChat(ch.id);
            console.log(`     ✅ ${chat.title}`);
        } catch (e) {
            console.log(`     ❌ ${e.message}`);
        }
    }
    console.log(`\n💾 Persistence:`);
    console.log(`   Post log: ${POST_LOG_FILE}`);
    console.log(`   Images:   ${IMAGES_DIR}`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup temp dirs only — post_images and postlog.json are permanent
process.on('exit', () => {
    if (fs.existsSync(tempDir))    fs.rmSync(tempDir,    { recursive: true, force: true });
    if (fs.existsSync(reportsDir)) fs.rmSync(reportsDir, { recursive: true, force: true });
});

bot.on('polling_error',          (e) => console.error('Polling error:', e.message));
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));