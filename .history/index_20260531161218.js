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

// Create data directory for persistent storage
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const POST_LOG_FILE = path.join(dataDir, 'postLog.json');

// Initialize Express
const app = express();
const port = process.env.PORT || 3001;

// Initialize Bot
const bot = new TelegramBot(BOT_TOKEN, {
    polling: true,
    request: { timeout: 30000 }
});

// ─────────────────────────────────────────────────────────────────────────────
// PERSISTENT POST LOG (saved to file)
// Structure: postLog[dateString] = { MOVIES: [...], WEBSERIES: [...], ANIME: [...] }
// Each entry: { title, year, messageId, channelType, imageBuffer (base64) }
// dateString format: 'YYYY-MM-DD'
// ─────────────────────────────────────────────────────────────────────────────
let postLog = {};

// Load post log from file
const loadPostLog = () => {
    try {
        if (fs.existsSync(POST_LOG_FILE)) {
            const data = fs.readFileSync(POST_LOG_FILE, 'utf8');
            const parsed = JSON.parse(data);
            // Convert base64 back to buffers
            for (const date in parsed) {
                for (const category in parsed[date]) {
                    if (parsed[date][category]) {
                        parsed[date][category] = parsed[date][category].map(post => ({
                            ...post,
                            imageBuffer: post.imageBuffer ? Buffer.from(post.imageBuffer, 'base64') : null
                        }));
                    }
                }
            }
            postLog = parsed;
            console.log('✅ Post log loaded from file');
        } else {
            console.log('📝 No existing post log found, starting fresh');
        }
    } catch (error) {
        console.error('Error loading post log:', error);
        postLog = {};
    }
};

// Save post log to file
const savePostLog = () => {
    try {
        // Convert buffers to base64 for JSON storage
        const toSave = {};
        for (const date in postLog) {
            toSave[date] = {};
            for (const category in postLog[date]) {
                if (postLog[date][category]) {
                    toSave[date][category] = postLog[date][category].map(post => ({
                        ...post,
                        imageBuffer: post.imageBuffer ? post.imageBuffer.toString('base64') : null
                    }));
                }
            }
        }
        fs.writeFileSync(POST_LOG_FILE, JSON.stringify(toSave, null, 2));
        console.log('💾 Post log saved to file');
    } catch (error) {
        console.error('Error saving post log:', error);
    }
};

// Load existing data on startup
loadPostLog();

// Save periodically (every 5 minutes)
setInterval(() => {
    savePostLog();
}, 5 * 60 * 1000);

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

// Save a post to persistent log with image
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
        savePostLog(); // Save immediately
        console.log(`📝 Logged post: ${title} (${year}) to ${category}`);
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

// Create a premium OTT style text overlay on image
const addPremiumTextOverlay = async (imageBuffer, title, year, season = null, episode = null, seasonFormat = null) => {
    try {
        const metadata = await sharp(imageBuffer).metadata();
        let imageWidth = metadata.width;
        let imageHeight = metadata.height;
        
        // Resize to 4:5 aspect ratio for premium look if needed
        const targetRatio = 4/5; // 4:5 aspect ratio
        const currentRatio = imageWidth / imageHeight;
        
        let resizeOptions = {};
        if (Math.abs(currentRatio - targetRatio) > 0.05) {
            // Resize to 4:5 aspect ratio
            if (currentRatio > targetRatio) {
                // Image is wider, crop width
                const newWidth = Math.floor(imageHeight * targetRatio);
                resizeOptions = {
                    width: newWidth,
                    height: imageHeight,
                    fit: 'cover',
                    position: 'center'
                };
            } else {
                // Image is taller, crop height
                const newHeight = Math.floor(imageWidth / targetRatio);
                resizeOptions = {
                    width: imageWidth,
                    height: newHeight,
                    fit: 'cover',
                    position: 'center'
                };
            }
        }
        
        let processedImage = imageBuffer;
        if (Object.keys(resizeOptions).length > 0) {
            processedImage = await sharp(imageBuffer)
                .resize(resizeOptions)
                .toBuffer();
            
            const newMetadata = await sharp(processedImage).metadata();
            imageWidth = newMetadata.width;
            imageHeight = newMetadata.height;
        }
        
        // Build season/episode text for caption (not on image anymore)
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
        
        // Create premium glassmorphism overlay
        const overlayHeight = Math.min(280, Math.max(160, Math.floor(imageHeight * 0.22)));
        const titleFontSize = Math.min(48, Math.max(28, Math.floor(imageWidth / 20)));
        const seasonFontSize = Math.floor(titleFontSize * 0.65);
        
        // Calculate text positions
        const titleText = `${title}`;
        const yearText = `(${year})`;
        
        // SVG for premium OTT style overlay
        const svgText = `<svg width="${imageWidth}" height="${imageHeight}">
            <defs>
                <!-- Gradient for glassmorphism effect -->
                <linearGradient id="glassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" style="stop-color:#000000;stop-opacity:0.95" />
                    <stop offset="30%" style="stop-color:#0a0a0a;stop-opacity:0.85" />
                    <stop offset="70%" style="stop-color:#1a1a2e;stop-opacity:0.75" />
                    <stop offset="100%" style="stop-color:#16213e;stop-opacity:0.9" />
                </linearGradient>
                
                <!-- Glow effect for text -->
                <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur"/>
                    <feFlood flood-color="#00d4ff" flood-opacity="0.5" result="color"/>
                    <feComposite in="color" in2="blur" operator="in" result="glow"/>
                    <feMerge>
                        <feMergeNode in="glow"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
                
                <!-- Drop shadow -->
                <filter id="textShadow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="2" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.9"/>
                </filter>
                
                <!-- Cinematic border gradient -->
                <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#00d4ff;stop-opacity:0.8" />
                    <stop offset="50%" style="stop-color:#ff00ff;stop-opacity:0.8" />
                    <stop offset="100%" style="stop-color:#00d4ff;stop-opacity:0.8" />
                </linearGradient>
            </defs>
            
            <!-- Glassmorphism overlay -->
            <rect x="0" y="${imageHeight - overlayHeight}" width="${imageWidth}" height="${overlayHeight}" fill="url(#glassGrad)"/>
            
            <!-- Top border line -->
            <line x1="0" y1="${imageHeight - overlayHeight}" x2="${imageWidth}" y2="${imageHeight - overlayHeight}" stroke="url(#borderGrad)" stroke-width="2"/>
            
            <!-- Title with premium styling -->
            <text x="25" y="${imageHeight - overlayHeight + 55}" font-family="'Helvetica Neue', 'Arial Black', sans-serif" font-size="${titleFontSize}" fill="#FFFFFF" font-weight="900" filter="url(#textShadow)" letter-spacing="1">
                ${escapeXml(titleText)}
            </text>
            
            <!-- Year with badge style -->
            <rect x="25" y="${imageHeight - overlayHeight + 70 + titleFontSize}" width="${Math.min(80, imageWidth - 50)}" height="26" rx="13" fill="#00d4ff" opacity="0.9"/>
            <text x="25" y="${imageHeight - overlayHeight + 70 + titleFontSize + 18}" font-family="'Helvetica Neue', sans-serif" font-size="13" fill="#000000" font-weight="bold" text-anchor="middle" dominant-baseline="middle">
                ${escapeXml(yearText)}
            </text>
            
            <!-- Decorative elements -->
            <rect x="${imageWidth - 3}" y="${imageHeight - overlayHeight}" width="3" height="${overlayHeight}" fill="url(#borderGrad)"/>
        </svg>`;
        
        const svgBuffer = Buffer.from(svgText);
        const finalImage = await sharp(processedImage)
            .composite([{ input: svgBuffer, blend: 'over' }])
            .jpeg({ quality: 95 })
            .toBuffer();
        
        return finalImage;
    } catch (error) {
        console.error('Error adding premium text overlay:', error);
        return imageBuffer;
    }
};

// Create collage from multiple images with premium styling
const createImageCollage = async (images, title, isWeekly = false) => {
    if (!images || images.length === 0) return null;
    
    try {
        const numImages = Math.min(images.length, 12); // Max 12 images per collage
        const cols = Math.min(3, Math.ceil(Math.sqrt(numImages)));
        const rows = Math.ceil(numImages / cols);
        
        const thumbWidth = 320;
        const thumbHeight = 400;
        const gap = 8;
        
        const collageWidth = cols * thumbWidth + (cols - 1) * gap;
        const collageHeight = rows * thumbHeight + (rows - 1) * gap;
        
        // Process and enhance each image
        const processedImages = await Promise.all(images.slice(0, numImages).map(async (img) => {
            if (!img.imageBuffer) return null;
            
            // Enhance image quality
            return await sharp(img.imageBuffer)
                .resize(thumbWidth, thumbHeight, { fit: 'cover' })
                .modulate({ brightness: 1.05, saturation: 1.1 })
                .sharpen()
                .toBuffer();
        }));
        
        const validImages = processedImages.filter(img => img !== null);
        if (validImages.length === 0) return null;
        
        // Create composite grid
        const composites = [];
        for (let i = 0; i < validImages.length; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const x = col * (thumbWidth + gap);
            const y = row * (thumbHeight + gap);
            composites.push({
                input: validImages[i],
                top: y,
                left: x
            });
        }
        
        // Create dark background
        let collage = sharp({
            create: {
                width: collageWidth,
                height: collageHeight,
                channels: 3,
                background: { r: 10, g: 10, b: 20 }
            }
        });
        
        collage = collage.composite(composites);
        
        // Add premium title header
        const headerHeight = 100;
        const totalHeight = collageHeight + headerHeight + 20;
        
        const svgHeader = `<svg width="${collageWidth}" height="${totalHeight}">
            <defs>
                <linearGradient id="headerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#0f0f1f;stop-opacity:1" />
                    <stop offset="50%" style="stop-color:#1a1a2e;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#0f0f1f;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#00d4ff;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#ff00ff;stop-opacity:1" />
                </linearGradient>
                <filter id="titleGlow">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur"/>
                    <feFlood flood-color="#00d4ff" flood-opacity="0.8" result="color"/>
                    <feComposite in="color" in2="blur" operator="in" result="glow"/>
                    <feMerge>
                        <feMergeNode in="glow"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            
            <!-- Header background -->
            <rect x="0" y="0" width="${collageWidth}" height="${headerHeight}" fill="url(#headerGrad)"/>
            
            <!-- Accent line -->
            <rect x="0" y="${headerHeight - 3}" width="${collageWidth}" height="3" fill="url(#accentGrad)"/>
            
            <!-- Title -->
            <text x="${collageWidth/2}" y="55" font-family="'Helvetica Neue', 'Arial Black', sans-serif" font-size="38" fill="#FFFFFF" text-anchor="middle" font-weight="900" filter="url(#titleGlow)" letter-spacing="3">
                ${escapeXml(title)}
            </text>
            
            <!-- Subtitle -->
            <text x="${collageWidth/2}" y="82" font-family="'Helvetica Neue', sans-serif" font-size="16" fill="#00d4ff" text-anchor="middle" font-weight="600" letter-spacing="2">
                PREMIUM COLLECTION
            </text>
        </svg>`;
        
        const headerBuffer = Buffer.from(svgHeader);
        const finalCollage = await sharp(collage)
            .extend({
                top: headerHeight,
                bottom: 0,
                left: 0,
                right: 0,
                background: { r: 10, g: 10, b: 20 }
            })
            .composite([{ input: headerBuffer, blend: 'over' }])
            .jpeg({ quality: 92 })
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
    
    return await createImageCollage(allPosts, `${category} • WEEKLY RECAP`, true);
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
                caption: `📅 <b>Daily Recap: ${displayDate}</b>\n\nPremium collection of all ${posts.length} ${category.toLowerCase()} updates.`,
                parse_mode: 'HTML'
            });
            await fs.promises.unlink(tempPath).catch(() => {});
            await new Promise(r => setTimeout(r, 800));
        }
    }
    
    // Send weekly collage at the end
    const weeklyCollage = await createWeeklyCollage(category);
    if (weeklyCollage && chatId) {
        const tempPath = path.join(tempDir, `weekly_${category}.jpg`);
        await fs.promises.writeFile(tempPath, weeklyCollage);
        await bot.sendPhoto(chatId, tempPath, {
            caption: `📊 ${emoji} <b>WEEKLY RECAP - ${category}</b>\n\nAll updates from the last 7 days combined into a premium collection.`,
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
    
    let seasonEpisodeLine = '';
    if (data.season && data.episode && data.seasonFormat) {
        const seasonEpisodeText = formatSeasonEpisode(data.season, data.episode, data.seasonFormat);
        seasonEpisodeLine = `⇒ <b>${seasonEpisodeText}</b>\n`;
    } else if (data.season && data.episode) {
        seasonEpisodeLine = `⇒ <b>S${data.season} • E${data.episode}</b>\n`;
    } else if (data.season) {
        const seasonText = data.season.includes(',') ? `Seasons ${data.season}` : `Season ${data.season}`;
        seasonEpisodeLine = `⇒ <b>${seasonText}</b>\n`;
    } else if (data.episode) {
        seasonEpisodeLine = `⇒ <b>Episodes ${data.episode}</b>\n`;
    }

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
        `${seasonEpisodeLine}${audioLine}${qualityLine}${genresLine}` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📥 <b>Download Now!</b>`
    ).trim();
};

// --- SEND POST (without follow buttons, with premium image styling) ---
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

    // Only Download and Website buttons - NO FOLLOW BUTTONS
    const inlineKeyboard = [
        [
            { text: '📥 Download', url: data.telegramLink },
            { text: '🌐 Website', url: WEBSITE_URL }
        ]
    ];

    let tempFilePath = null;
    try {
        // Add premium OTT style text overlay to image
        const styledImage = await addPremiumTextOverlay(
            data.imageBuffer, 
            data.title, 
            data.year, 
            data.season, 
            data.episode, 
            data.seasonFormat
        );
        
        tempFilePath = await saveTempImage(styledImage);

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
                `🎨 Premium OTT styling applied to image\n` +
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

// --- KEYBOARD BUILDERS (same as before, keeping for brevity) ---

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
        '🎬 <b>ArcXzone Post Creator Bot v12.0</b>\n\n' +
        '<b>✨ PREMIUM FEATURES:</b>\n' +
        '• 🎨 Premium OTT style image overlays\n' +
        '• 🌟 Glassmorphism & cinematic lighting effects\n' +
        '• 📸 Combined image collages in reports\n' +
        '• 💾 Persistent data storage (no data loss)\n' +
        '• 🎯 Any channel combination (no restrictions)\n' +
        '• 📊 Daily & Weekly visual recaps\n' +
        '• 📝 Season & Episode info in CAPTION only\n\n' +
        '<b>Post Commands:</b>\n' +
        '/createpost — Create a new post\n' +
        '/cancel — Cancel current post\n\n' +
        '<b>Report Commands:</b>\n' +
        '/moviesreport — Last 7 days movies with premium collages\n' +
        '/seriesreport — Last 7 days web series with premium collages\n' +
        '/animereport — Last 7 days anime with premium collages\n' +
        '/weeklyrecap — Get weekly recap for all categories\n\n' +
        '<b>Utility Commands:</b>\n' +
        '/channels — List configured channels\n' +
        '/verify — Verify channel access\n\n' +
        '<b>Premium Design Features:</b>\n' +
        '• Dark theme with cinematic lighting\n' +
        '• Glassmorphism effects\n' +
        '• Neon glow text\n' +
        '• 4:5 aspect ratio optimization\n' +
        '• Professional typography\n' +
        '• Ultra realistic OTT platform look',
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
    await bot.sendMessage(chatId, '📊 Generating movies report with premium collages...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('MOVIES', chatId);
    await bot.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
});

bot.onText(/\/seriesreport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating series report with premium collages...', { parse_mode: 'HTML' });
    const message = await buildReportMessage('WEBSERIES', chatId);
    await bot.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true
    });
});

bot.onText(/\/animereport/, async (msg) => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, '❌ Unauthorized.');
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, '📊 Generating anime report with premium collages...', { parse_mode: 'HTML' });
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
    
    await bot.sendMessage(chatId, '📊 Generating complete weekly recap with premium collages...', { parse_mode: 'HTML' });
    
    const categories = ['MOVIES', 'WEBSERIES', 'ANIME'];
    for (const cat of categories) {
        const weeklyCollage = await createWeeklyCollage(cat);
        if (weeklyCollage) {
            const tempPath = path.join(tempDir, `weekly_full_${cat}.jpg`);
            await fs.promises.writeFile(tempPath, weeklyCollage);
            await bot.sendPhoto(chatId, tempPath, {
                caption: `📊 <b>WEEKLY RECAP - ${cat}</b>\n\nPremium collection of all updates from the last 7 days.`,
                parse_mode: 'HTML'
            });
            await fs.promises.unlink(tempPath).catch(() => {});
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    
    await bot.sendMessage(chatId, '✅ Weekly recap completed! Use /moviesreport, /seriesreport, or /animereport for detailed daily breakdowns.', { parse_mode: 'HTML' });
});

// Combined all-in-one report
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
        message += `\n`;
    }
    message += '<i>Use /verify to check bot access</i>\n\n<i>Data is PERSISTENT - reports survive bot restarts!</i>';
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

    // Channel selection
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

    // Season/Episode format selection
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

    // Audio selection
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

    // Quality selection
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

    // Genres selection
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
            await bot.sendMessage(chatId, '📸 Image received! Applying premium OTT styling...');
            try {
                const imageBuffer = await downloadImage(photo.file_id);
                state.data.imageBuffer = imageBuffer; // Store original for collage
                state.data.processedImage = imageBuffer;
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
                    `✅ Image ready with premium styling!\n\n` +
                    `📌 Title: ${escapeHtml(state.data.title)}${seasonEpisodeInfo}\n` +
                    `📅 Year: ${state.data.year}\n` +
                    `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                    `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                    `🎭 Genres: ${state.data.genres && state.data.genres.length ? escapeHtml(state.data.genres.join(', ')) : 'Not specified'}\n` +
                    `🎨 Premium OTT styling (glassmorphism + cinematic lighting)\n\n` +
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
            await bot.sendMessage(chatId, '📝 Sending posts to selected channels with premium styling...');

            try {
                // Send to all selected channels
                for (const channel of state.data.channels) {
                    await sendFinalPost(state.data, channel, chatId, true);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                await bot.sendMessage(chatId,
                    `✅ <b>All posts sent successfully!</b>\n\n` +
                    `📢 Posted to: ${state.data.channels.map(c => CHANNELS[c]?.title || c).join(', ')}\n` +
                    `🎨 Premium OTT styling applied to all images\n` +
                    `📊 Auto-logged with persistent storage (data survives bot restarts!)\n` +
                    `📝 Season & Episode info appears in CAPTION only\n` +
                    `🎭 Use /moviesreport, /seriesreport, or /animereport to see premium collages!`,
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
        version: '12.0',
        channels: Object.keys(CHANNELS),
        features: [
            '✅ Premium OTT style image overlays with glassmorphism',
            '✅ Dark theme with cinematic lighting effects',
            '✅ 4:5 aspect ratio optimization',
            '✅ Persistent data storage (no data loss on restart)',
            '✅ Combined image collages for daily reports',
            '✅ Weekly recap collages for each category',
            '✅ Original images preserved for collages',
            '✅ Season & Episode info in CAPTION only',
            '✅ Download + Website buttons only (no follow buttons)',
            '✅ Audio/Language selection (multiple)',
            '✅ Quality selection (multiple)',
            '✅ Genre selection (multiple)',
            '✅ Clickable hyperlinks in reports'
        ],
        reportCommands: {
            '/moviesreport': 'Last 7 days movies with premium collages',
            '/seriesreport': 'Last 7 days web series with premium collages',
            '/animereport': 'Last 7 days anime with premium collages',
            '/report': 'All three categories with collages',
            '/weeklyrecap': 'Get weekly recap collages for all categories'
        },
        dataPersistence: {
            location: dataDir,
            file: 'postLog.json',
            autoSave: 'Every 5 minutes'
        }
    });
});

// Save on process exit
process.on('SIGINT', () => {
    console.log('\n💾 Saving post log before exit...');
    savePostLog();
    process.exit();
});

process.on('SIGTERM', () => {
    console.log('\n💾 Saving post log before exit...');
    savePostLog();
    process.exit();
});

app.listen(port, async () => {
    console.log(`\n✅ Bot v12.0 started on port ${port}`);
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
    console.log(`\n📊 PERSISTENT DATA STORAGE:`);
    console.log(`   📁 Data location: ${dataDir}`);
    console.log(`   📄 Log file: ${POST_LOG_FILE}`);
    console.log(`   💾 Auto-save every 5 minutes`);
    console.log(`   ✅ Data survives bot restarts!`);
    console.log(`\n🎨 PREMIUM OTT STYLING:`);
    console.log(`   • Glassmorphism effects`);
    console.log(`   • Cinematic lighting`);
    console.log(`   • Neon glow text`);
    console.log(`   • 4:5 aspect ratio optimization`);
    console.log(`   • Professional typography`);
    console.log(`\n📊 REPORT COMMANDS WITH PREMIUM COLLAGES:`);
    console.log(`   /moviesreport — Movies with daily & weekly premium collages`);
    console.log(`   /seriesreport — Series with daily & weekly premium collages`);
    console.log(`   /animereport  — Anime with daily & weekly premium collages`);
    console.log(`   /report       — All three categories with collages`);
    console.log(`   /weeklyrecap  — Get weekly recap collages only`);
    console.log(`\n💾 Post data is PERSISTENT - no more data loss on restart!`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup on exit
const cleanup = () => {
    console.log('\n🧹 Cleaning up temporary files...');
    savePostLog();
    if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
};

process.on('exit', cleanup);
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));