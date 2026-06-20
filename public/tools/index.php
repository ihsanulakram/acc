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
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }
        .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    </style>
</head>
<body class="min-h-screen flex items-center justify-center p-4">

    <div class="w-full max-w-lg kawaii-card rounded-[32px] p-6 md:p-8 relative overflow-hidden">
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-pink-200 rounded-full blur-3xl opacity-50"></div>
        <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-200 rounded-full blur-3xl opacity-50"></div>

        <div class="relative z-10">
            <h1 class="text-2xl font-black text-center mb-1 text-[#4A4A4A]">AFFILIATE <span class="gradient-text">TOOL</span></h1>
            <p class="text-center text-xs text-gray-400 mb-8 font-medium">Chuyển đổi link chuẩn 100% từ Shopee API</p>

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
                    <button id="btnYoutube" onclick="generate('youtube')" class="btn-youtube text-white py-4 rounded-2xl font-bold flex flex-col items-center gap-1 hover:scale-[1.02] active:scale-95 transition-transform">
                        <i data-lucide="youtube" class="w-6 h-6"></i>
                        <span>YouTube Mode</span>
                        <span class="text-[9px] opacity-80 font-medium bg-black/20 px-2 py-0.5 rounded-full">Cửa Hàng</span>
                    </button>
                    <button id="btnFacebook" onclick="generate('facebook')" class="btn-facebook text-white py-4 rounded-2xl font-bold flex flex-col items-center gap-1 hover:scale-[1.02] active:scale-95 transition-transform">
                        <i data-lucide="facebook" class="w-6 h-6"></i>
                        <span>Facebook Mode</span>
                        <span class="text-[9px] opacity-80 font-medium bg-black/20 px-2 py-0.5 rounded-full">Fake Source</span>
                    </button>
                </div>

                <!-- Status Area -->
                <div id="statusArea" class="hidden">
                    <div class="bg-yellow-50 border-2 border-yellow-200 rounded-2xl p-4 text-center">
                        <div class="flex items-center justify-center gap-2 text-yellow-700 font-bold">
                            <i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i>
                            <span id="statusText">Đang chờ Worker xử lý...</span>
                        </div>
                        <p class="text-xs text-yellow-600 mt-2">Đảm bảo Worker đang chạy trên Shopee Affiliate!</p>
                    </div>
                </div>
            </div>

            <div id="resultArea" class="hidden mt-8 pt-8 border-t-2 border-dashed border-[#FFD4E5]">
                <div class="bg-white border-2 border-[#FFD4E5] rounded-2xl p-4 relative">
                    <span class="absolute -top-3 left-4 bg-[#FF69B4] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Result</span>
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
        const API_URL = '/shopee_api/worker_api.php';
        let currentSource = 'youtube';
        let pollInterval = null;

        async function generate(source) {
            const link = document.getElementById('inputLink').value.trim();
            if(!link) return alert('Vui lòng nhập link!');

            currentSource = source;
            
            // Disable buttons
            document.getElementById('btnYoutube').disabled = true;
            document.getElementById('btnFacebook').disabled = true;
            document.getElementById('btnYoutube').style.opacity = '0.5';
            document.getElementById('btnFacebook').style.opacity = '0.5';
            
            // Show status
            document.getElementById('statusArea').classList.remove('hidden');
            document.getElementById('resultArea').classList.add('hidden');
            document.getElementById('statusText').textContent = 'Đang gửi link vào Queue...';
            lucide.createIcons();

            try {
                // Step 1: Add task to queue
                const addRes = await fetch(`${API_URL}?action=add_task`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ link: link })
                });
                const addData = await addRes.json();
                
                if (addData.error) {
                    throw new Error(addData.error);
                }
                
                const taskId = addData.task_id;
                document.getElementById('statusText').textContent = `Đang chờ Worker... (Task #${taskId})`;
                
                // Step 2: Poll for result
                pollInterval = setInterval(async () => {
                    try {
                        const checkRes = await fetch(`${API_URL}?action=check_status`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ task_id: taskId })
                        });
                        const checkData = await checkRes.json();
                        
                        if (checkData.task) {
                            const task = checkData.task;
                            
                            if (task.status === 'completed' && task.short_link) {
                                clearInterval(pollInterval);
                                onSuccess(task.short_link);
                            } else if (task.status === 'error') {
                                clearInterval(pollInterval);
                                onError('Worker lỗi: ' + (task.error_msg || 'Unknown'));
                            } else {
                                document.getElementById('statusText').textContent = `Đang xử lý... (${task.status})`;
                            }
                        }
                    } catch (e) {
                        // Keep polling
                    }
                }, 1000); // Poll every 1 second
                
                // Timeout after 60 seconds
                setTimeout(() => {
                    if (pollInterval) {
                        clearInterval(pollInterval);
                        onError('Timeout: Worker không phản hồi sau 60 giây. Kiểm tra lại Worker!');
                    }
                }, 60000);
                
            } catch (e) {
                onError('Lỗi: ' + e.message);
            }
        }

        function onSuccess(shopeeLink) {
            // Hide status, show result
            document.getElementById('statusArea').classList.add('hidden');
            document.getElementById('resultArea').classList.remove('hidden');
            
            // Wrap with fake source
            let finalLink = shopeeLink;
            if (currentSource === 'youtube') {
                const encoded = encodeURIComponent(shopeeLink);
                finalLink = `https://www.youtube.com/redirect?q=${encoded}`;
                document.getElementById('noteText').innerHTML = '✅ <b>YouTube Mode:</b> Link chuẩn Shopee + Fake nguồn YouTube.';
            } else {
                const encoded = encodeURIComponent(shopeeLink);
                finalLink = `https://l.facebook.com/l.php?u=${encoded}`;
                document.getElementById('noteText').innerHTML = '✅ <b>Facebook Mode:</b> Link chuẩn Shopee + Fake nguồn Facebook.';
            }
            
            document.getElementById('resultLink').textContent = finalLink;
            navigator.clipboard.writeText(finalLink);
            
            // Re-enable buttons
            resetButtons();
        }

        function onError(message) {
            document.getElementById('statusArea').classList.add('hidden');
            alert(message);
            resetButtons();
        }

        function resetButtons() {
            document.getElementById('btnYoutube').disabled = false;
            document.getElementById('btnFacebook').disabled = false;
            document.getElementById('btnYoutube').style.opacity = '1';
            document.getElementById('btnFacebook').style.opacity = '1';
        }

        function copyResult() {
            navigator.clipboard.writeText(document.getElementById('resultLink').textContent);
        }

        function openResult() {
            window.open(document.getElementById('resultLink').textContent, '_blank');
        }
    </script>
</body>
</html>
