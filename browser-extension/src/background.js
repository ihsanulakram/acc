/**
 * VuVuMiu Shopee Affiliate - Background Service Worker
 * Chạy ngầm, xử lý API và quản lý trạng thái
 */

const CONFIG = {
    SHOPEE_AFFILIATE_URL: 'https://affiliate.shopee.co.id',
    GRAPHQL_ENDPOINT: 'https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink',
    BATCH_SIZE: 10,
    API_TIMEOUT: 15000,
    RATE_LIMIT_DELAY: 2000,
    MAX_RETRIES: 2,
};

// ============ STATE ============
let sessionState = {
    isLoggedIn: false,
    csrfToken: null,
    lastActivity: null,
    totalConverted: 0,
    sessionStart: null,
    errors: [],
};

// ============ INITIALIZATION ============
chrome.runtime.onInstalled.addListener(async () => {
    console.log('[VuVuMiu] Extension installed');
    
    // Create context menus
    chrome.contextMenus.create({
        id: 'convertPageLinks',
        title: 'Chuyển tất cả link Shopee trên trang này',
        contexts: ['page']
    });
    
    chrome.contextMenus.create({
        id: 'convertSelectionLinks',
        title: 'Chuyển link Shopee trong vùng chọn',
        contexts: ['selection']
    });
    
    // Open welcome page
    chrome.tabs.create({
        url: chrome.runtime.getURL('popup/welcome.html')
    });
});

chrome.runtime.onStartup.addListener(async () => {
    console.log('[VuVuMiu] Browser started, checking session...');
    await checkSessionStatus();
});

// ============ CONTEXT MENU HANDLERS ============
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'convertPageLinks') {
        chrome.tabs.sendMessage(tab.id, { action: 'convertAllLinks' });
    } else if (info.menuItemId === 'convertSelectionLinks') {
        chrome.tabs.sendMessage(tab.id, { action: 'convertSelectionLinks' });
    }
});

// ============ COMMAND HANDLERS ============
chrome.commands.onCommand.addListener(async (command, tab) => {
    if (command === 'convert-on-page') {
        chrome.tabs.sendMessage(tab.id, { action: 'convertAllLinks' });
    } else if (command === 'toggle-panel') {
        chrome.tabs.sendMessage(tab.id, { action: 'togglePanel' });
    }
});

// ============ MESSAGE HANDLING ============
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse).catch(err => {
        console.error('[VuVuMiu] Message error:', err);
        sendResponse({ success: false, error: err.message });
    });
    return true; // async response
});

async function handleMessage(message, sender) {
    switch (message.action) {
        case 'getCSRFToken':
            return await getCSRFTokenFromAffiliate();

        case 'convertLinks':
            return await convertLinksBatch(message.links, sender.tab);

        case 'convertLinksWithUI':
            return await convertLinksWithUI(message.links, sender.tab);

        case 'checkSession':
            return await checkSessionStatus();

        case 'getStats':
            return getStats();

        case 'refreshSession':
            return await refreshSession();

        case 'injectAndConvert':
            return await injectAndConvert(sender.tab);

        case 'openAffiliatePage':
            return await openAffiliatePage();

        default:
            throw new Error(`Unknown action: ${message.action}`);
    }
}

// ============ SESSION MANAGEMENT ============
async function checkSessionStatus() {
    try {
        const tab = await findOrCreateAffiliateTab();
        if (!tab) {
            sessionState.isLoggedIn = false;
            return { isLoggedIn: false, reason: 'no_affiliate_tab' };
        }

        // Check for login indicators in the page
        const results = await chrome.tabs.sendMessage(tab.id, { action: 'checkLogin' }).catch(() => null);
        
        if (results && results.isLoggedIn) {
            sessionState.isLoggedIn = true;
            sessionState.lastActivity = Date.now();
            return { isLoggedIn: true, csrf: results.csrf };
        } else {
            sessionState.isLoggedIn = false;
            return { isLoggedIn: false, reason: 'not_logged_in' };
        }
    } catch (err) {
        sessionState.isLoggedIn = false;
        return { isLoggedIn: false, error: err.message };
    }
}

async function findOrCreateAffiliateTab() {
    const tabs = await chrome.tabs.query({ url: '*://affiliate.shopee.co.id/*' });
    return tabs.length > 0 ? tabs[0] : null;
}

async function openAffiliatePage() {
    const tab = await findOrCreateAffiliateTab();
    if (tab) {
        await chrome.tabs.update(tab.id, { active: true });
        return { success: true, tabId: tab.id };
    } else {
        const newTab = await chrome.tabs.create({
            url: 'https://affiliate.shopee.co.id/offer/custom_link',
            active: true
        });
        // Wait for page to load
        await new Promise(resolve => setTimeout(resolve, 3000));
        return { success: true, tabId: newTab.id };
    }
}

async function getCSRFTokenFromAffiliate() {
    try {
        const tab = await findOrCreateAffiliateTab();
        if (!tab) {
            // Try to inject into current tab
            return { success: false, error: 'Vui lòng mở trang affiliate.shopee.co.id trước' };
        }

        const result = await chrome.tabs.sendMessage(tab.id, { action: 'getCSRF' });
        if (result && result.csrf) {
            sessionState.csrfToken = result.csrf;
            sessionState.isLoggedIn = true;
            return { success: true, csrf: result.csrf };
        }
        return { success: false, error: 'Không lấy được CSRF token' };
    } catch (err) {
        return { success: false, error: err.message };
    }
}

async function refreshSession() {
    console.log('[VuVuMiu] Refreshing session...');
    const tab = await findOrCreateAffiliateTab();
    if (tab) {
        await chrome.tabs.reload(tab.id);
        await new Promise(r => setTimeout(r, 3000));
    }
    return await checkSessionStatus();
}

// ============ CORE CONVERSION ============
async function convertLinksBatch(links, sourceTab) {
    if (!links || links.length === 0) {
        return { success: false, error: 'Không có link nào để chuyển' };
    }

    // Get CSRF token
    const csrfResult = await getCSRFTokenFromAffiliate();
    if (!csrfResult.success) {
        return csrfResult;
    }

    const csrf = csrfResult.csrf;
    const results = [];

    // Process in batches
    for (let i = 0; i < links.length; i += CONFIG.BATCH_SIZE) {
        const batch = links.slice(i, i + CONFIG.BATCH_SIZE);
        
        try {
            const batchResult = await convertBatchAPI(batch, csrf, sourceTab);
            results.push(...batchResult);
            
            // Small delay between batches
            if (i + CONFIG.BATCH_SIZE < links.length) {
                await sleep(CONFIG.RATE_LIMIT_DELAY);
            }
        } catch (err) {
            console.error('[VuVuMiu] Batch error:', err);
            // Add error results for this batch
            batch.forEach(link => {
                results.push({ original: link, shortLink: null, error: err.message });
            });
        }
    }

    const successCount = results.filter(r => r.shortLink).length;
    sessionState.totalConverted += successCount;
    sessionState.lastActivity = Date.now();

    return {
        success: successCount > 0,
        results,
        stats: {
            total: links.length,
            success: successCount,
            failed: links.length - successCount
        }
    };
}

async function convertBatchAPI(links, csrf, sourceTab) {
    // Build GraphQL request
    const payload = {
        operationName: 'batchGetCustomLink',
        query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
            batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                shortLink longLink failCode
            }
        }`,
        variables: {
            linkParams: links.map(url => ({ originalLink: url, advancedLinkParams: {} })),
            sourceCaller: 'CUSTOM_LINK_CALLER'
        }
    };

    // Execute via content script (uses page's context/cookies)
    const tab = await findOrCreateAffiliateTab();
    if (!tab) {
        throw new Error('Không tìm thấy tab affiliate.shopee.co.id');
    }

    const result = await chrome.tabs.sendMessage(tab.id, {
        action: 'executeGraphQL',
        payload,
        csrf
    });

    if (!result || !result.data) {
        throw new Error(result?.error || 'API call failed');
    }

    const data = result.data;
    
    // Parse results
    return links.map((originalLink, index) => {
        const item = data[index] || {};
        return {
            original: originalLink,
            shortLink: item.shortLink || null,
            longLink: item.longLink || null,
            error: item.failCode || (item.shortLink ? null : 'NO_RESULT')
        };
    });
}

// ============ CONVERT WITH UI FEEDBACK ============
async function convertLinksWithUI(links, sourceTab) {
    if (!sourceTab) {
        return { success: false, error: 'Không xác định được tab nguồn' };
    }

    // Send to content script for UI feedback
    try {
        const result = await chrome.tabs.sendMessage(sourceTab.id, {
            action: 'convertWithUI',
            links
        });
        return result;
    } catch (err) {
        // If content script not available, fall back to background processing
        return await convertLinksBatch(links, sourceTab);
    }
}

// ============ INJECT AND CONVERT ============
async function injectAndConvert(tab) {
    // Inject conversion script directly into the page
    return await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: runInlineConversion
    }).then(() => ({ success: true }))
      .catch(err => ({ success: false, error: err.message }));
}

// ============ UTILITY ============
function getStats() {
    const uptime = sessionState.sessionStart 
        ? Math.round((Date.now() - sessionState.sessionStart) / 1000) 
        : 0;
    
    return {
        ...sessionState,
        uptimeSeconds: uptime,
        formattedUptime: formatUptime(uptime)
    };
}

function formatUptime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============ INLINE CONVERSION (fallback) ============
async function runInlineConversion() {
    // This runs in page context - full access to cookies/session
    const csrfMatch = document.cookie.match(/csrftoken=([^;]+)/);
    if (!csrfMatch) {
        window.postMessage({ type: 'VUVUMIU_RESULT', success: false, error: 'No CSRF' }, '*');
        return;
    }

    const csrf = csrfMatch[1];
    
    // Extract links from page
    const links = extractShopeeLinks(document.body.innerText);
    
    if (links.length === 0) {
        window.postMessage({ type: 'VUVUMIU_RESULT', success: false, error: 'No links found' }, '*');
        return;
    }

    // Call API
    const payload = {
        operationName: 'batchGetCustomLink',
        query: `query batchGetCustomLink($linkParams:[CustomLinkParam!],$sourceCaller:SourceCaller){
            batchCustomLink(linkParams:$linkParams,sourceCaller:$sourceCaller){
                shortLink longLink failCode
            }
        }`,
        variables: {
            linkParams: links.map(u => ({ originalLink: u, advancedLinkParams: {} })),
            sourceCaller: 'CUSTOM_LINK_CALLER'
        }
    };

    try {
        const resp = await fetch('https://affiliate.shopee.co.id/api/v3/gql?q=batchCustomLink', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'csrf-token': csrf,
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify(payload),
            credentials: 'include'
        });

        const json = await resp.json();
        const data = json.data?.batchCustomLink || [];
        
        window.postMessage({ 
            type: 'VUVUMIU_RESULT', 
            success: true, 
            data,
            originalLinks: links
        }, '*');
    } catch (err) {
        window.postMessage({ type: 'VUVUMIU_RESULT', success: false, error: err.message }, '*');
    }

    function extractShopeeLinks(text) {
        const patterns = [
            /https?:\/\/(?:www\.)?shopee\.vn\/[^\s"'<>)}\]]+/gi,
            /https?:\/\/s\.shopee\.vn\/[^\s"'<>)}\]]+/gi,
            /https?:\/\/shp\.ee\/[^\s"'<>)}\]]+/gi,
        ];
        const all = patterns.flatMap(r => text.match(r) || []);
        return [...new Set(all.map(l => l.replace(/[.,;:!?]+$/, '')))];
    }
}

console.log('[VuVuMiu] Background service worker initialized');
