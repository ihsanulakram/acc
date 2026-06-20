/**
 * Shopee Affiliate Bridge - Content Script
 * Runs on affiliate.shopee.co.id and listens for conversion requests
 */

(function () {
    'use strict';

    console.log('[Shopee Bridge] Extension loaded on affiliate.shopee.co.id');

    // Listen for messages from parent window (popup opener)
    window.addEventListener('message', async function (event) {
        const data = event.data;

        if (data && data.type === 'CONVERT_LINKS' && Array.isArray(data.links)) {
            console.log('[Shopee Bridge] Received conversion request:', data.links.length, 'links');

            try {
                const results = await convertLinks(data.links);

                // Send results back
                event.source.postMessage({
                    type: 'CONVERT_RESULT',
                    success: true,
                    results: results,
                    requestId: data.requestId
                }, event.origin);

                console.log('[Shopee Bridge] Sent results:', results.length, 'items');

            } catch (error) {
                console.error('[Shopee Bridge] Error:', error);
                event.source.postMessage({
                    type: 'CONVERT_RESULT',
                    success: false,
                    error: error.message,
                    requestId: data.requestId
                }, event.origin);
            }
        }
    });

    // Conversion function using real browser session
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
                    credentials: 'include', // Use real session cookies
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
                console.error('[Shopee Bridge] Batch error:', error);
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

    // Show visual indicator
    const indicator = document.createElement('div');
    indicator.id = 'shopee-bridge-indicator';
    indicator.innerHTML = `
        <div style="
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: linear-gradient(135deg, #10B981, #059669);
            color: white;
            padding: 12px 20px;
            border-radius: 12px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 13px;
            font-weight: 600;
            box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
            z-index: 999999;
            display: flex;
            align-items: center;
            gap: 8px;
            animation: slideIn 0.3s ease-out;
        ">
            <span style="font-size: 18px;">🔗</span>
            <span>Affiliate Bridge Active</span>
        </div>
        <style>
            @keyframes slideIn {
                from { transform: translateX(100px); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        </style>
    `;
    document.body.appendChild(indicator);

})();
