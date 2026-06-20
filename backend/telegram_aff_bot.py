"""
Telegram Bot - Chuyển link Shopee sang Affiliate
Lấy cookies từ database thông qua API thay vì hardcode
"""

import requests
import json
import re
import logging
from telegram import Update
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, filters

# =========================================================================
# CẤU HÌNH
# =========================================================================

# URL API backend của bạn (lấy từ config.js)
API_BASE_URL = "https://vuvumiu.uk/shopee_api"

# Token bot Telegram
BOT_TOKEN = '8197617655:AAEGVK3J9iQBnH-CIB-XoYvZSOgy6vi9ur8'

logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)


# =========================================================================
# HÀM LẤY COOKIES VÀ HEADERS TỪ DATABASE
# =========================================================================

def get_aff_config_from_api():
    """
    Lấy cookies và headers từ API (database) thay vì hardcode.
    Gọi đến endpoint settings_api.php để lấy cấu hình.
    """
    try:
        url = f"{API_BASE_URL}/settings_api.php?action=get_settings"
        response = requests.get(url, timeout=10)
        data = response.json()
        
        # API trả về format: {"status": "success", "data": {...}}
        if data.get('status') == 'success':
            settings = data.get('data', {})
            cookies_raw = settings.get('aff_cookies', '{}')
            headers_raw = settings.get('aff_headers', '{}')
            
            cookies = json.loads(cookies_raw) if cookies_raw else {}
            headers = json.loads(headers_raw) if headers_raw else {}
            
            return cookies, headers
        else:
            logging.error(f"Lỗi lấy config từ API: {data.get('message')}")
            return None, None
            
    except Exception as e:
        logging.error(f"Lỗi kết nối API: {str(e)}")
        return None, None


# =========================================================================
# HÀM CHUYỂN LINK AFFILIATE
# =========================================================================

def get_shopee_short_link(original_url):
    """
    Chuyển link gốc thành link affiliate.
    Lấy cookies từ database thông qua API.
    """
    # Lấy cookies và headers từ database
    cookies, headers = get_aff_config_from_api()
    
    if not cookies or not headers:
        logging.error("Không lấy được cookies/headers từ database")
        return None
    
    # Payload GraphQL
    json_data = {
        'operationName': 'batchGetCustomLink',
        'query': '''
        query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){
          batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){
            shortLink
            longLink
            failCode
          }
        }
        ''',
        'variables': {
            'linkParams': [
                {
                    'originalLink': original_url,
                    'advancedLinkParams': {},
                },
            ],
            'sourceCaller': 'CUSTOM_LINK_CALLER',
        },
    }

    try:
        response = requests.post(
            'https://affiliate.shopee.co.id/api/v3/gql',
            params={'q': 'batchCustomLink'},
            cookies=cookies,
            headers=headers,
            json=json_data,
            timeout=15
        )

        data = response.json()

        if 'data' in data and 'batchCustomLink' in data['data']:
            results = data['data']['batchCustomLink']
            if results and len(results) > 0:
                item = results[0]
                short_link = item.get('shortLink')
                if short_link:
                    return short_link
                else:
                    fail_code = item.get('failCode')
                    logging.error(f"Shopee API FailCode: {fail_code}")
                    return None
    except Exception as e:
        logging.error(f"Lỗi kết nối Shopee: {str(e)}")
        return None

    return None


def convert_via_php_api(original_url):
    """
    Phương án backup: Gọi trực tiếp API convert_affiliate.php
    Đơn giản hơn vì PHP xử lý hết
    """
    try:
        url = f"{API_BASE_URL}/convert_affiliate.php"
        response = requests.post(
            url,
            json={'originalLink': original_url},
            timeout=15
        )
        data = response.json()
        
        if 'data' in data and 'batchCustomLink' in data['data']:
            results = data['data']['batchCustomLink']
            if results and len(results) > 0:
                return results[0].get('shortLink')
        
        return None
    except Exception as e:
        logging.error(f"Lỗi gọi PHP API: {str(e)}")
        return None


# =========================================================================
# HANDLERS TELEGRAM
# =========================================================================

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        '🛒 Xin chào! Gửi cho tôi bất kỳ tin nhắn nào chứa link Shopee.\n'
        '📎 Tôi sẽ chuyển thành link Affiliate cho bạn!\n\n'
        '💡 Cookies được lấy từ database, không cần cập nhật thủ công trong code.')


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    original_text = update.message.text
    if not original_text:
        return

    # Tìm tất cả các link trong tin nhắn
    urls = re.findall(r'(https?://\S+)', original_text)

    if not urls:
        return

    # Lọc chỉ link Shopee
    shopee_urls = [url for url in urls if 'shopee' in url or 'shp.ee' in url]
    
    if not shopee_urls:
        return

    await update.message.reply_text("⏳ Đang xử lý các link...")

    processed_text = original_text
    count_success = 0

    for url in shopee_urls:
        # Thử phương án 1: Gọi trực tiếp API Shopee với cookies từ DB
        aff_link = get_shopee_short_link(url)
        
        # Nếu thất bại, thử phương án 2: Gọi PHP API
        if not aff_link:
            aff_link = convert_via_php_api(url)
        
        if aff_link:
            processed_text = processed_text.replace(url, aff_link)
            count_success += 1

    # Gửi kết quả
    if count_success > 0:
        await update.message.reply_text(f"✅ Đã chuyển {count_success} link:\n\n{processed_text}")
    else:
        await update.message.reply_text(
            "❌ Không tạo được link nào.\n\n"
            "Nguyên nhân có thể:\n"
            "• Cookies trong database đã hết hạn\n"
            "• Link không hợp lệ\n"
            "• Lỗi kết nối API"
        )


async def check_cookies(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Lệnh kiểm tra cookies có hoạt động không"""
    cookies, headers = get_aff_config_from_api()
    
    if cookies and headers:
        cookie_count = len(cookies)
        header_count = len(headers)
        await update.message.reply_text(
            f"✅ Đã lấy được config từ database!\n"
            f"• Cookies: {cookie_count} items\n"
            f"• Headers: {header_count} items"
        )
    else:
        await update.message.reply_text(
            "❌ Không lấy được config từ database.\n"
            "Kiểm tra lại API_BASE_URL và database."
        )


# =========================================================================
# MAIN
# =========================================================================

if __name__ == '__main__':
    print("="*50)
    print("🤖 SHOPEE AFFILIATE BOT")
    print("📦 Cookies được lấy từ database")
    print(f"🔗 API URL: {API_BASE_URL}")
    print("="*50)
    
    application = ApplicationBuilder().token(BOT_TOKEN).build()

    # Handlers
    application.add_handler(CommandHandler('start', start))
    application.add_handler(CommandHandler('check', check_cookies))
    application.add_handler(MessageHandler(filters.TEXT & (~filters.COMMAND), handle_message))

    print("Bot đang chạy... Nhấn Ctrl+C để dừng")
    application.run_polling()
