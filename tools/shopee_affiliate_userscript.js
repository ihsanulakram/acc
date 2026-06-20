// ==UserScript==
// @name         Shopee Affiliate Bridge
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Bridge for converting Shopee links via real browser session
// @match        https://affiliate.shopee.co.id/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ============================================
    // BRIDGE MODE: Listen for postMessage from parent
    // ============================================

    const ALLOWED_ORIGINS = [
        'http://localhost:5173',
        'http://localhost:3000',
        'https://vuvumiu.uk',
        'http://127.0.0.1:5173'
    ];

    window.addEventListener('message', async function (event) {
        // Security check
        if (!ALLOWED_ORIGINS.some(origin => event.origin.startsWith(origin.split(':')[0]))) {
            // Allow all origins for development, but log warning
            console.warn('[Bridge] Message from unknown origin:', event.origin);
        }

        const data = event.data;

        // Check if this is a conversion request
        if (data && data.type === 'CONVERT_LINKS' && Array.isArray(data.links)) {
            console.log('[Bridge] Received conversion request:', data.links.length, 'links');

            try {
                const results = await convertLinks(data.links);

                // Send results back to parent
                event.source.postMessage({
                    type: 'CONVERT_RESULT',
                    success: true,
                    results: results,
                    requestId: data.requestId
                }, event.origin);

                console.log('[Bridge] Sent results back:', results.length, 'items');

            } catch (error) {
                event.source.postMessage({
                    type: 'CONVERT_RESULT',
                    success: false,
                    error: error.message,
                    requestId: data.requestId
                }, event.origin);
            }
        }
    });

    // ============================================
    // CONVERSION FUNCTION - Uses real browser session
    // ============================================

    async function convertLinks(links) {
        const BATCH_SIZE = 20;
        const allResults = [];

        for (let i = 0; i < links.length; i += BATCH_SIZE) {
            const batch = links.slice(i, i + BATCH_SIZE);

            const linkParams = batch.map(link => ({
                originalLink: link,
                advancedLinkParams: {}
            }));

            try {
                const response = await fetch('https://affiliate.shopee.co.id/api/v3/gql', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include', // THIS IS THE KEY - uses real session!
                    body: JSON.stringify({
                        operationName: 'batchGetCustomLink',
                        query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){
                            batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){
                                shortLink
                                longLink
                                failCode
                            }
                        }`,
                        variables: {
                            linkParams: linkParams,
                            sourceCaller: 'CUSTOM_LINK_CALLER'
                        }
                    })
                });

                const data = await response.json();

                if (data.data && data.data.batchCustomLink) {
                    data.data.batchCustomLink.forEach((item, index) => {
                        allResults.push({
                            originalLink: batch[index],
                            shortLink: item.shortLink || null,
                            failCode: item.failCode || null
                        });
                    });
                } else if (data.error) {
                    // API error - mark all as failed
                    batch.forEach(link => {
                        allResults.push({
                            originalLink: link,
                            shortLink: null,
                            failCode: data.error
                        });
                    });
                }

                // Small delay between batches
                if (i + BATCH_SIZE < links.length) {
                    await new Promise(r => setTimeout(r, 300));
                }

            } catch (error) {
                console.error('[Bridge] Batch error:', error);
                batch.forEach(link => {
                    allResults.push({
                        originalLink: link,
                        shortLink: null,
                        failCode: 'NETWORK_ERROR'
                    });
                });
            }
        }

        return allResults;
    }

    // ============================================
    // VISUAL INDICATOR
    // ============================================

    const indicator = document.createElement('div');
    indicator.innerHTML = `
        <div style="
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: linear-gradient(135deg, #10B981, #059669);
            color: white;
            padding: 12px 20px;
            border-radius: 12px;
            font-family: Arial, sans-serif;
            font-size: 13px;
            font-weight: bold;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 999999;
            display: flex;
            align-items: center;
            gap: 8px;
        ">
            <span style="font-size: 18px;">🔗</span>
            <span>Affiliate Bridge Active</span>
        </div>
    `;
    document.body.appendChild(indicator);

    console.log('[Shopee Affiliate Bridge] v2.0 initialized - listening for postMessage');
})();
