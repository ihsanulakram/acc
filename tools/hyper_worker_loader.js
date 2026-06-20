// HYPER Worker v4.0 - Auto-load bootstrapper
// This bookmarklet fetches and executes the full worker code
// with the correct cookie context (credentials: 'include')

(function () {
    // Show loading indicator
    var loader = document.createElement('div');
    loader.id = '__hyper_loader';
    loader.innerHTML = '<div style="position:fixed;bottom:80px;right:20px;background:linear-gradient(135deg,#1a1a2e,#16213e);color:white;padding:16px 24px;border-radius:14px;font-family:-apple-system,sans-serif;font-size:14px;font-weight:bold;z-index:9999999;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid rgba(233,69,96,0.3)">🚀 HYPER Worker: Dang tai...</div>';
    document.body.appendChild(loader);

    var s = document.createElement('script');
    s.src = 'https://vuvumiu.uk/shopee_api/hyper_worker_full.js?_=' + Date.now();
    s.onload = function () {
        var el = document.getElementById('__hyper_loader');
        if (el) el.remove();
    };
    s.onerror = function () {
        var el = document.getElementById('__hyper_loader');
        if (el) { el.innerHTML = '<div style="position:fixed;bottom:80px;right:20px;background:#c0392b;color:white;padding:12px 20px;border-radius:14px;font-family:-apple-system,sans-serif;font-size:13px;font-weight:bold;z-index:9999999">❌ Khong tai duoc Worker. Kiem tra mang!</div>'; }
    };
    (document.head || document.documentElement).appendChild(s);
})();
