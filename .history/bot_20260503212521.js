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
    ANIME:     { id: '-1003033120966', title: 'Anime',     username: '@ArcXzone_Animeverse' },
    MOVIES:    { id: '-1003120000876', title: 'Movies',    username: '@ArcXzone_MovieVault' },
    ARCXZONE:  { id: '-1003645641842', title: 'ArcXzone',  username: '@arcxzoneteam' }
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
    'ENGLISH':     ['English',     'Original',            '🇬🇧 English'],
    'HINDI':       ['Hindi',       'हिंदी',               '🇮🇳 Hindi'],
    'TAMIL':       ['Tamil',       'தமிழ்',               '🇮🇳 Tamil'],
    'TELUGU':      ['Telugu',      'తెలుగు',              '🇮🇳 Telugu'],
    'MALAYALAM':   ['Malayalam',   'മലയാളം',              '🇮🇳 Malayalam'],
    'KANNADA':     ['Kannada',     'ಕನ್ನಡ',               '🇮🇳 Kannada'],
    'BENGALI':     ['Bengali',     'বাংলা',               '🇮🇳 Bengali'],
    'MARATHI':     ['Marathi',     'मराठी',               '🇮🇳 Marathi'],
    'JAPANESE':    ['Japanese',    '日本語',               '🇯🇵 Japanese'],
    'KOREAN':      ['Korean',      '한국어',               '🇰🇷 Korean'],
    'SPANISH':     ['Spanish',     'Español',             '🇪🇸 Spanish'],
    'FRENCH':      ['French',      'Français',            '🇫🇷 French'],
    'GERMAN':      ['German',      'Deutsch',             '🇩🇪 German'],
    'ITALIAN':     ['Italian',     'Italiano',            '🇮🇹 Italian'],
    'PORTUGUESE':  ['Portuguese',  'Português',           '🇵🇹 Portuguese'],
    'RUSSIAN':     ['Russian',     'Русский',             '🇷🇺 Russian'],
    'CHINESE':     ['Chinese',     '中文',                 '🇨🇳 Chinese'],
    'THAI':        ['Thai',        'ไทย',                 '🇹🇭 Thai'],
    'INDONESIAN':  ['Indonesian',  'Bahasa Indonesia',    '🇮🇩 Indonesian'],
    'VIETNAMESE':  ['Vietnamese',  'Tiếng Việt',          '🇻🇳 Vietnamese'],
    'ARABIC':      ['Arabic',      'العربية',             '🇸🇦 Arabic'],
    'TURKISH':     ['Turkish',     'Türkçe',              '🇹🇷 Turkish'],
    'POLISH':      ['Polish',      'Polski',              '🇵🇱 Polish'],
    'DUTCH':       ['Dutch',       'Nederlands',          '🇳🇱 Dutch'],
    'SWEDISH':     ['Swedish',     'Svenska',             '🇸🇪 Swedish'],
    'MULTI_AUDIO': ['Multi Audio', 'Multiple Languages',  '🎵 Multi Audio'],
    'HINDI_ENG':   ['Hindi & English', 'Dual Audio',      '🇮🇳🇬🇧 Hindi & English'],
    'DOLBY':       ['Dolby Audio', 'Dolby Atmos',         '🎧 Dolby Audio'],
    'AAC':         ['AAC',         'AAC 5.1',             '🎵 AAC'],
    'FLAC':        ['FLAC',        'Lossless',            '🎵 FLAC']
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
    'Family', 'War', 'Western'
];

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

// --- STATE MANAGEMENT ---
const userStates = {};

const STEPS = {
    IDLE:                      'IDLE',
    AWAITING_TYPE:             'AWAITING_TYPE',
    AWAITING_SECONDARY_TYPE:   'AWAITING_SECONDARY_TYPE',
    AWAITING_TITLE:            'AWAITING_TITLE',
    AWAITING_YEAR:             'AWAITING_YEAR',
    AWAITING_SEASON_FORMAT:    'AWAITING_SEASON_FORMAT',
    AWAITING_SEASON:           'AWAITING_SEASON',
    AWAITING_EPISODE:          'AWAITING_EPISODE',
    AWAITING_AUDIO:            'AWAITING_AUDIO',
    AWAITING_QUALITY:          'AWAITING_QUALITY',
    AWAITING_GENRES:           'AWAITING_GENRES',
    AWAITING_IMAGE:            'AWAITING_IMAGE',
    AWAITING_TELEGRAM_LINK:    'AWAITING_TELEGRAM_LINK',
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
        return result;
    } else if (season) {
        return `Season ${season}`;
    } else if (episode) {
        return `Episodes ${episode}`;
    }
    return '';
};

// Improved image text overlay with proper line wrapping
const addTextToImage = async (imageBuffer, title, year, season = null, episode = null, seasonFormat = null) => {
    try {
        const metadata = await sharp(imageBuffer).metadata();
        const width = metadata.width;
        const height = metadata.height;
        
        // Calculate font sizes based on image dimensions
        const titleFontSize = Math.min(52, Math.max(28, Math.floor(width / 18)));
        const yearFontSize = Math.min(42, Math.max(22, Math.floor(width / 22)));
        const seasonFontSize = Math.min(38, Math.max(20, Math.floor(width / 24)));
        
        // Calculate bar height (increased for potential two lines)
        let barHeight = Math.min(160, Math.max(110, Math.floor(height / 8)));
        
        // Calculate padding
        const padding = 25;
        const lineHeight = titleFontSize + 8;
        
        // Prepare title with potential line break
        let titleLine1 = title;
        let titleLine2 = '';
        let needsSecondLine = false;
        
        // Calculate max characters per line based on font size and image width
        const maxCharsPerLine = Math.floor((width - padding * 2) / (titleFontSize * 0.6));
        
        // Check if we need to add season/episode info
        let seasonEpisodeText = '';
        if (season && episode && seasonFormat) {
            seasonEpisodeText = formatSeasonEpisode(season, episode, seasonFormat);
        } else if (season && episode) {
            seasonEpisodeText = `S${season}E${episode}`;
        } else if (season) {
            seasonEpisodeText = `Season ${season}`;
        } else if (episode) {
            seasonEpisodeText = `Episodes ${episode}`;
        }
        
        // Check if title is too long
        if (title.length > maxCharsPerLine) {
            // Find a good break point (preferably at space)
            let breakPoint = maxCharsPerLine;
            for (let i = maxCharsPerLine; i > maxCharsPerLine - 20; i--) {
                if (title[i] === ' ') {
                    breakPoint = i;
                    break;
                }
            }
            titleLine1 = title.substring(0, breakPoint);
            titleLine2 = title.substring(breakPoint + 1);
            needsSecondLine = true;
            barHeight = Math.min(200, Math.max(140, Math.floor(height / 7))); // Increase bar height for two lines
        }
        
        // Calculate Y positions
        const startY = height - barHeight + 45;
        const title1Y = startY;
        const title2Y = needsSecondLine ? startY + lineHeight : startY;
        const seasonY = needsSecondLine ? title2Y + lineHeight : title1Y + lineHeight;
        const yearY = seasonEpisodeText ? seasonY : (needsSecondLine ? title2Y + lineHeight : title1Y + lineHeight);
        
        // Prepare SVG elements
        let svgElements = `<rect x="0" y="${height - barHeight}" width="${width}" height="${barHeight}" fill="black" opacity="0.85"/>`;
        
        // Add title first line
        svgElements += `<text x="${padding}" y="${title1Y}" font-family="Arial, Helvetica, sans-serif" font-size="${titleFontSize}" fill="white" font-weight="bold" font-style="italic">${escapeXml(titleLine1)}</text>`;
        
        // Add title second line if needed
        if (needsSecondLine) {
            svgElements += `<text x="${padding}" y="${title2Y}" font-family="Arial, Helvetica, sans-serif" font-size="${titleFontSize}" fill="white" font-weight="bold" font-style="italic">${escapeXml(titleLine2)}</text>`;
        }
        
        // Add season/episode if available (on a new line)
        if (seasonEpisodeText) {
            svgElements += `<text x="${padding}" y="${seasonY}" font-family="Arial, Helvetica, sans-serif" font-size="${seasonFontSize}" fill="#FFD700" font-weight="bold">🎬 ${escapeXml(seasonEpisodeText)}</text>`;
        }
        
        // Add year (right-aligned)
        const yearText = `📅 ${year}`;
        const yearApproxWidth = yearText.length * (yearFontSize * 0.6);
        const yearX = width - yearApproxWidth - padding;
        svgElements += `<text x="${yearX}" y="${yearY}" font-family="Arial, Helvetica, sans-serif" font-size="${yearFontSize}" fill="#FFD700" font-weight="bold">📅 ${escapeXml(year)}</text>`;

        const svgText = `<svg width="${width}" height="${height}">${svgElements}</svg>`;

        return await sharp(imageBuffer)
            .composite([{ input: Buffer.from(svgText), blend: 'over' }])
            .jpeg({ quality: 90 })
            .toBuffer();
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

// --- BUILD CAPTION (MULTICOLOR) ---
// NOTE: Telegram HTML supports <b>, <i>, <u>, <s>, <code>, <pre>, <a href>
// For multicolor effect we use a combination of bold, italic, underline,
// emoji color blocks, and Unicode colored text tricks via emoji + bold styling.
const buildPostCaption = (data, channelType) => {

    // ── Title line ──────────────────────────────────────────────────────────
    // Cyan-ish feel: bold + movie clapper emoji in gold
    const titleLine =
        `🎬 <b>${escapeHtml(data.title)}</b>` +
        `  ` +
        `<b>【</b><i>${escapeHtml(data.year)}</i><b>】</b>\n`;

    // ── Divider ─────────────────────────────────────────────────────────────
    const divider1 = `<b>┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</b>\n`;

    // ── Audio line ──────────────────────────────────────────────────────────
    let audioLine = '';
    if (data.audio && data.audio.length > 0 && data.audio[0] !== 'NOT_SPECIFIED') {
        const audioNames = data.audio.map(audioKey => {
            const audioDetails = AUDIO_OPTIONS[audioKey];
            return audioDetails ? audioDetails[0] : audioKey;
        });
        // Label in italic + value in bold
        audioLine = `🎙 <i>Audio</i>  <b>›</b>  <b>${escapeHtml(audioNames.join(' • '))}</b>\n`;
    } else if (data.customAudio) {
        audioLine = `🎙 <i>Audio</i>  <b>›</b>  <b>${escapeHtml(data.customAudio)}</b>\n`;
    }

    // ── Quality line ─────────────────────────────────────────────────────────
    let qualityLine = '';
    if (data.quality && data.quality.length > 0) {
        qualityLine = `📺 <i>Quality</i>  <b>›</b>  <b>${escapeHtml(data.quality.join(' • '))}</b>\n`;
    }

    // ── Genres line ──────────────────────────────────────────────────────────
    let genresLine = '';
    if (data.genres && data.genres.length > 0) {
        // Each genre wrapped in code tag for a "chip" look
        const genreChips = data.genres.map(g => `<code>${escapeHtml(g)}</code>`).join(' ');
        genresLine = `🎭 <i>Genre</i>  <b>›</b>  ${genreChips}\n`;
    }

    // ── Divider 2 ────────────────────────────────────────────────────────────
    const divider2 = `<b>━━━━━━━━━━━━━━━━━━━━━━━━</b>\n`;

    // ── Download CTA ─────────────────────────────────────────────────────────
    // Big, punchy line — bold + underline
    const ctaLine = `<u><b>📥  T A P   T O   D O W N L O A D  📥</b></u>`;

    return (
        titleLine +
        divider1 +
        audioLine +
        qualityLine +
        genresLine +
        divider2 +
        ctaLine
    ).trim();
};

// Get follow buttons for a specific channel
// NOTE: Telegram buttons cannot have custom background colors — that is
// controlled entirely by the Telegram app.  We improve the visual feel by
// adding a 🔷 (blue diamond) emoji prefix to every button label so they
// read as "light-blue accented" to the user.
const getFollowButtons = (channelType) => {
    const config = FOLLOW_CONFIG[channelType];
    if (!config || !config.channels || config.channels.length === 0) {
        return [];
    }
    
    const buttons = [];
    for (const channel of config.channels) {
        buttons.push({
            text: `🔷 Follow ${channel.title}`,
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
    // All button labels carry a 🔷 blue-diamond prefix for the light-blue feel
    const inlineKeyboard = [];
    
    // First row: Download and Website buttons side by side
    const firstRow = [
        { text: '🔷 📥 Download', url: data.telegramLink },
        { text: '🔷 🌐 Website',  url: WEBSITE_URL }
    ];
    inlineKeyboard.push(firstRow);
    
    // Second row: Follow buttons (if any) — already prefixed in getFollowButtons()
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
                extraInfo = `\n📺 ${seasonEpisodeText}`;
            } else if (data.season && data.episode) {
                extraInfo = `\n📺 Season ${data.season} | Episodes ${data.episode}`;
            } else if (data.season) {
                extraInfo = `\n📺 Season ${data.season}`;
            } else if (data.episode) {
                extraInfo = `\n📺 Episodes ${data.episode}`;
            }

            await bot.sendMessage(chatId,
                `✅ <b>POST SENT SUCCESSFULLY!</b>\n\n` +
                `📌 Title: ${escapeHtml(data.title)}${extraInfo}\n` +
                `📅 Year: ${data.year}\n` +
                `🎧 Audio: ${escapeHtml(audioMsg)}\n` +
                `🎞️ Quality: ${escapeHtml(qualityMsg)}\n` +
                `🎭 Genres: ${data.genres && data.genres.length ? escapeHtml(data.genres.join(', ')) : 'Not specified'}\n` +
                `📢 Channel: ${targetChannel.title}\n` +
                `🔘 Buttons: 🔷 Download + 🔷 Website (side by side)${followButtons.length > 0 ? ' + 🔷 Follow buttons' : ''}\n` +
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

// Season/Episode format selection
const showSeasonFormatSelection = async (chatId, messageId = null) => {
    const keyboardRows = [
        [
            { text: '🔷 Season 3 | Episodes 70', callback_data: 'format_Season {season} | Episodes {episode}' },
            { text: '🔷 S3 E70',                 callback_data: 'format_S{season} E{episode}' }
        ],
        [
            { text: '🔷 S3 • Episodes 70',           callback_data: 'format_S{season} • Episodes {episode}' },
            { text: '🔷 Season 3 (Episodes 70)',      callback_data: 'format_Season {season} (Episodes {episode})' }
        ],
        [
            { text: '🔷 📺 Season 3 | 🎬 Episodes 70', callback_data: 'format_📺 Season {season} | 🎬 Episodes {episode}' },
            { text: '🔷 ✏️ Custom Format',              callback_data: 'format_custom' }
        ],
        [
            { text: '🔷 ⏭️ Skip Season/Episode', callback_data: 'format_skip' }
        ]
    ];

    const message = `📺 <b>Select Season/Episode Display Format</b>\n\nChoose how you want season and episode to appear on the IMAGE:\n\nExample: Season 3, Episodes 70`;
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
        { text: `${selectedChannels.includes('ARCXZONE') ? '✅' : '🔷'} ArcXzone (Main)`, callback_data: 'channel_ARCXZONE' },
        { text: `${selectedChannels.includes('WEBSERIES') ? '✅' : '🔷'} Webseries`,       callback_data: 'channel_WEBSERIES' },
        { text: `${selectedChannels.includes('ANIME') ? '✅' : '🔷'} Anime`,               callback_data: 'channel_ANIME' },
        { text: `${selectedChannels.includes('MOVIES') ? '✅' : '🔷'} Movies`,             callback_data: 'channel_MOVIES' }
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
                text: `${isSelected ? '✅' : '🔷'} ${AUDIO_OPTIONS[audioKey][2]}`, 
                callback_data: `audio_${audioKey}` 
            });
        }
        keyboardRows.push(row);
    }
    
    keyboardRows.push([{ text: '🔷 ✏️ Custom Audio/Language', callback_data: 'audio_custom' }]);
    
    if (selectedAudios.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedAudios.length} selected)`, callback_data: 'audio_done' }]);
    } else {
        keyboardRows.push([{ text: '🔷 ⏭️ Skip', callback_data: 'audio_skip' }]);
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
                text: `${isSelected ? '✅' : '🔷'} ${quality}`, 
                callback_data: `quality_${quality.replace(/\s/g, '_')}` 
            });
        }
        keyboardRows.push(row);
    }
    
    keyboardRows.push([{ text: '🔷 ✏️ Custom Quality', callback_data: 'quality_custom' }]);
    
    if (selectedQualities.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedQualities.length} selected)`, callback_data: 'quality_done' }]);
    } else {
        keyboardRows.push([{ text: '🔷 ⏭️ Skip', callback_data: 'quality_skip' }]);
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
                text: `${isSelected ? '✅' : '🔷'} ${genre}`, 
                callback_data: `genre_${genre}` 
            });
        }
        keyboardRows.push(row);
    }
    
    keyboardRows.push([
        { text: '🔷 ✏️ Custom Genres', callback_data: 'genre_custom' }
    ]);
    
    if (selectedGenres.length > 0) {
        keyboardRows.push([{ text: `✅ Done (${selectedGenres.length} selected)`, callback_data: 'genre_done' }]);
    } else {
        keyboardRows.push([{ text: '🔷 ⏭️ Skip', callback_data: 'genre_skip' }]);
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
        '🎬 <b>ArcXzone Post Creator Bot</b>\n\n' +
        '<b>Commands:</b>\n' +
        '/createpost — Create a new post\n' +
        '/cancel — Cancel current post\n' +
        '/channels — List configured channels\n' +
        '/verify — Verify channel access\n\n' +
        '<b>Post includes:</b>\n' +
        '• Dual channel posting (ArcXzone + one other channel)\n' +
        '• Title & Year (on image overlay)\n' +
        '• Season & Episodes (only on image, not in caption)\n' +
        '• Audio / Language (multiple selection)\n' +
        '• Quality (multiple selection)\n' +
        '• Genres (multiple selection)\n' +
        '• 🔷 Download + 🔷 Website buttons (side by side)\n' +
        '• 🔷 Follow buttons for other channels (except main channel)\n' +
        '• Multicolor caption for eye-catching posts',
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
    const chatId   = query.message.chat.id;
    const userId   = query.from.id;
    const msgId    = query.message.message_id;
    const data     = query.data;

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
    const chatId  = msg.chat.id;
    const userId  = msg.from.id;
    const text    = msg.text;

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
            const photo  = msg.photo[msg.photo.length - 1];
            await bot.sendMessage(chatId, '📸 Image received! Processing...');
            try {
                const imageBuffer = await downloadImage(photo.file_id);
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

                await bot.sendMessage(chatId,
                    `✅ Image processed!\n\n` +
                    `📌 Title: ${escapeHtml(state.data.title)}\n` +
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
        status:   'running',
        bot:      'ArcXzone Post Creator Bot',
        version:  '8.0',
        channels: Object.keys(CHANNELS),
        features: [
            'Dual channel posting (ArcXzone + one other)',
            'Smart image text overlay with auto line wrapping',
            'Season & Episode only on images (not in caption)',
            'Auto line break for long titles',
            'Multiple seasons/episodes support',
            'Custom format option for season/episode display',
            'Audio/Language selection (multiple)',
            'Quality selection (multiple)',
            'Genre selection (multiple)',
            '🔷 Light-blue accent buttons (Download + Website side by side)',
            '🔷 Light-blue accent Follow buttons for other channels',
            'Multicolor caption with bold/italic/code styling',
            'Direct image upload'
        ]
    });
});

app.listen(port, async () => {
    console.log(`\n✅ Bot started on port ${port}`);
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
    console.log(`📺 Image Text Features:`);
    console.log(`   • Auto line wrapping for long titles`);
    console.log(`   • Season/Episode only on images`);
    console.log(`   • Multiple format options`);
    console.log(`   • Dynamic font sizing based on image dimensions`);
    console.log(`🔷 Button Style (v8.0):`);
    console.log(`   • All buttons prefixed with 🔷 for light-blue accent`);
    console.log(`   • Row 1: 🔷 Download + 🔷 Website (side by side)`);
    console.log(`   • Row 2: 🔷 Follow buttons for other channels`);
    console.log(`🎨 Caption Style (v8.0):`);
    console.log(`   • Title: bold with 【year】 brackets`);
    console.log(`   • Audio: italic label + bold value`);
    console.log(`   • Quality: italic label + bold value`);
    console.log(`   • Genres: code-tag chips`);
    console.log(`   • CTA: bold + underline download call-to-action`);
    console.log(`\n✨ Fixed Issues:`);
    console.log(`   • Long series names now wrap to next line on images`);
    console.log(`   • Season/Episode only appear on images, not in captions`);
    console.log(`   • Improved text positioning and formatting`);
    console.log(`\n📱 Bot ready! Use /start in Telegram.\n`);
});

// Cleanup
process.on('exit', () => {
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
});

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
process.on('unhandledRejection', (error) => console.error('Unhandled rejection:', error));