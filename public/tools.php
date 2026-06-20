<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Shopee Affiliate Tool - Vuvumiu</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <style>
        body { font-family: 'Lexend', sans-serif; background: #FFF0F5; }
        .gradient-text { background: linear-gradient(to right, #FF69B4, #FF1493); -webkit-background-clip: text; color: transparent; }
        .kawaii-card { background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(10px); border: 2px solid #FFD4E5; box-shadow: 0 10px 30px rgba(255, 105, 180, 0.15); }
        .btn-youtube { background: linear-gradient(135deg, #FF0000, #CC0000); box-shadow: 0 4px 15px rgba(255, 0, 0, 0.3); }
        .btn-facebook { background: linear-gradient(135deg, #1877F2, #0C63D4); box-shadow: 0 4px 15px rgba(24, 119, 242, 0.3); }
        .active-tab { background: white; color: #FF69B4; border-color: #FF69B4; }
        .inactive-tab { background: #FFF0F5; color: #999; border-color: transparent; }
    </style>
</head>
<body class="min-h-screen flex items-center justify-center p-4">

    <div class="w-full max-w-lg kawaii-card rounded-[32px] p-6 md:p-8 relative overflow-hidden">
        <!-- Decoration -->
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-pink-200 rounded-full blur-3xl opacity-50"></div>
        <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-200 rounded-full blur-3xl opacity-50"></div>

        <div class="relative z-10">
            <h1 class="text-2xl font-black text-center mb-1 text-[#4A4A4A]">AFFILIATE <span class="gradient-text">TOOL</span></h1>
            <p class="text-center text-xs text-gray-400 mb-8 font-medium">Tạo link tracking chuẩn chỉ trong 1 giây</p>

            <!-- Input Area -->
            <div class="space-y-6">
                <div>
                    <label class="block text-xs font-bold text-gray-500 uppercase mb-2 ml-2">Dán Link Sản Phẩm</label>
                    <div class="relative">
                        <input type="text" id="inputLink" 
                            class="w-full bg-white border-2 border-[#FFD4E5] rounded-2xl py-4 pl-12 pr-4 text-gray-700 font-medium focus:border-[#FF69B4] focus:ring-4 focus:ring-[#FF69B4]/10 outline-none transition-all placeholder-gray-300"
                            placeholder="https://shopee.co.id/product/...">
                        <i data-lucide="link" class="absolute left-4 top-1/2 -translate-y-1/2 text-[#FF69B4] w-5 h-5"></i>
                        <button onclick="document.getElementById('inputLink').value = '';" class="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-red-400">
                            <i data-lucide="x" class="w-5 h-5"></i>
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <button onclick="generate('youtube')" class="btn-youtube text-white py-4 rounded-2xl font-bold flex flex-col items-center gap-1 hover:scale-[1.02] active:scale-95 transition-transform">
                        <i data-lucide="youtube" class="w-6 h-6"></i>
                        <span>YouTube Mode</span>
                        <span class="text-[9px] opacity-80 font-medium bg-black/20 px-2 py-0.5 rounded-full">Fake Source</span>
                    </button>
                    <button onclick="generate('facebook')" class="btn-facebook text-white py-4 rounded-2xl font-bold flex flex-col items-center gap-1 hover:scale-[1.02] active:scale-95 transition-transform">
                        <i data-lucide="facebook" class="w-6 h-6"></i>
                        <span>Facebook Mode</span>
                        <span class="text-[9px] opacity-80 font-medium bg-black/20 px-2 py-0.5 rounded-full">Raw Link</span>
                    </button>
                </div>
            </div>

            <!-- Result Area -->
            <div id="resultArea" class="hidden mt-8 pt-8 border-t-2 border-dashed border-[#FFD4E5] animate-bounce-in">
                <div class="bg-white border-2 border-[#FFD4E5] rounded-2xl p-4 relative">
                    <span id="resultLabel" class="absolute -top-3 left-4 bg-[#FF69B4] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Result</span>
                    
                    <div class="break-all text-sm font-mono text-gray-600 mb-3 max-h-32 overflow-y-auto" id="resultLink"></div>
                    
                    <div class="flex gap-2">
                        <button onclick="copyResult()" class="flex-1 bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-colors flex items-center justify-center gap-2">
                            <i data-lucide="copy" class="w-4 h-4"></i> Copy
                        </button>
                        <button onclick="openResult()" class="px-4 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-colors">
                            <i data-lucide="external-link" class="w-5 h-5"></i>
                        </button>
                    </div>
                </div>
                <p id="noteText" class="text-[10px] text-center mt-3 text-gray-400 font-medium"></p>
            </div>
        </div>
    </div>

    <script>
        lucide.createIcons();
        // Point to the backend API. 
        // Assuming webroot is the parent folder, or /backend/ is accessible.
        // If tools.php is in /public/, then /backend/ is ../backend/
        // But via HTTP, it depends on virtual host. 
        // We'll try the common relative path for simple setups.
        const API_URL = '../backend/template_api.php'; 

        async function generate(source) {
            const link = document.getElementById('inputLink').value.trim();
            if(!link) return alert('Vui lòng nhập link!');

            const btn = event.currentTarget;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i> Processing...';
            lucide.createIcons();

            try {
                const res = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ link, source })
                });
                const data = await res.json();

                if (data.status === 'success') {
                    let finalLink = data.short_link; // This is the Long Link (Disabled wrapping)

                    // LOGIC WRAPPER
                    if (source === 'youtube') {
                        // Apply YouTube Redirect Wrapper
                        const encoded = encodeURIComponent(finalLink);
                        finalLink = `https://www.youtube.com/redirect?q=${encoded}`;
                        document.getElementById('noteText').innerHTML = '✅ <b>YouTube Mode:</b> Link đã được bọc Redirect để fake nguồn YouTube.';
                    } else {
                        // Facebook Raw
                        document.getElementById('noteText').innerHTML = '✅ <b>Facebook Mode:</b> Link gốc nguyên bản (Raw), không bọc, chuẩn để lên Camp Ads.';
                    }

                    document.getElementById('resultLink').textContent = finalLink;
                    document.getElementById('resultArea').classList.remove('hidden');
                    
                    // Auto copy
                    navigator.clipboard.writeText(finalLink);
                    // alert('Đã tạo và copy link!'); // Removed alert for smoother UX
                } else {
                    alert('Lỗi: ' + data.message);
                }
            } catch (e) {
                alert('Lỗi kết nối server (Có thể do đường dẫn API chưa đúng): ' + e.message);
            } finally {
                btn.innerHTML = originalContent;
                lucide.createIcons();
            }
        }

        function copyResult() {
            const text = document.getElementById('resultLink').textContent;
            navigator.clipboard.writeText(text);
            alert('Đã copy!');
        }

        function openResult() {
            const text = document.getElementById('resultLink').textContent;
            window.open(text, '_blank');
        }
    </script>
</body>
</html>
