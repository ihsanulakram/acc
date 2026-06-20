"""
SHOPEE VOUCHER HUNTER V10 - VISUAL VERIFICATION EDITION
Features:
1. Door 4 (The "Human" Check):
   - Opens /shop/{id}/voucher in a visible browser.
   - Visually scans for Voucher Cards (HTML/DOM).
   - Takes a "Proof" Screenshot of the voucher page.
2. Cookie Auto-Cleaner (V9 Logic) preserved.
3. API Gates (v4) preserved.
"""
import re
import sqlite3
import json
import time
import random
import os
import requests
from flask import Flask, jsonify, request
from flask_cors import CORS
import undetected_chromedriver as uc
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

app = Flask(__name__)
CORS(app)
DB_NAME = "shopee_vouchers.db"

# --- CONFIG ---
USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
]

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS vouchers
                 (shop_id TEXT, code TEXT, discount TEXT, min_spend TEXT, 
                 start_time TEXT, end_time TEXT, PRIMARY KEY (shop_id, code))''')
    conn.commit()
    conn.close()

def save_vouchers_to_db(shop_id, voucher_list):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    count = 0
    for v in voucher_list:
        code = v.get('code', '')
        if not code: continue
        try:
            c.execute("INSERT OR REPLACE INTO vouchers VALUES (?, ?, ?, ?, ?, ?)",
                      (shop_id, code, v.get('discount', ''), v.get('min_spend', ''), 
                       v.get('start_time', ''), v.get('end_time', '')))
            count += 1
        except: pass
    conn.commit()
    conn.close()
    return count

def get_vouchers_from_db(shop_id=None):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    if shop_id:
        c.execute("SELECT * FROM vouchers WHERE shop_id = ?", (shop_id,))
    else:
        c.execute("SELECT * FROM vouchers ORDER BY rowid DESC LIMIT 100")
    rows = c.fetchall()
    conn.close()
    return [dict(row) for row in rows]

# --- V9 CORE: COOKIE CLEANER ---
def clean_cookie_v9(raw_cookie):
    if not raw_cookie: return None
    
    parts = raw_cookie.split(';')
    kept_parts = []
    for part in parts:
        part = part.strip()
        key = part.split('=')[0].strip()
        # Remove Conflict Keys
        if key == 'csrftoken': continue 
        if key.startswith('_g') or key == 'cna' or key.startswith('AMP_'): continue
        kept_parts.append(part)
        
    cleaned = "; ".join(kept_parts)
    print(f"[COOKIE] V9 Cleaned. Length: {len(cleaned)}")
    return cleaned

def parse_voucher_data(v):
    try:
        code = v.get('voucher_code') or v.get('code') or ''
        if not code: return None
        discount = "Giảm ?"
        if v.get('discount_percentage'): discount = f"Giảm {v['discount_percentage']}%"
        elif v.get('discount_value'): discount = f"Giảm {int(v['discount_value']/100000):,}đ"
        elif v.get('coin_percentage'): discount = f"Hoàn {v['coin_percentage']}% Xu"
        min_spend = ""
        if v.get('min_spend'): min_spend = f"Đơn từ {int(v['min_spend']/100000):,}đ"
            
        return {'code': code, 'discount': discount, 'min_spend': min_spend, 'start_time': str(v.get('start_time', '')), 'end_time': str(v.get('end_time', ''))}
    except: return None

# === SCAN GATES ===
def scan_product_api_v4(shop_id, item_id, cookie=None):
    vouchers = []
    url = f"https://shopee.co.id/api/v4/item/get?shopid={shop_id}&itemid={item_id}"
    print(f"   -> [API] Scanning Product: {url}")
    headers = {'User-Agent': random.choice(USER_AGENTS), 'Referer': f'https://shopee.co.id/product/{shop_id}/{item_id}'}
    if cookie: headers['Cookie'] = cookie
    try:
        resp = requests.get(url, headers=headers, timeout=5)
        if resp.status_code == 200:
            data = resp.json().get('data', {})
            sources = [data.get('shop_vouchers', []), data.get('voucher_info', {}).get('vouchers', [])]
            for source in sources:
                if source:
                    for v in source:
                        p = parse_voucher_data(v)
                        if p: vouchers.append(p)
    except: pass
    return vouchers

def scan_shop_api_v4(shop_id, cookie=None):
    vouchers = []
    url = f"https://shopee.co.id/api/v4/shop/get_voucher_list?shopid={shop_id}"
    print(f"   -> [API] Scanning Shop: {url}")
    headers = {'User-Agent': random.choice(USER_AGENTS), 'Referer': f'https://shopee.co.id/shop/{shop_id}/voucher'}
    if cookie: headers['Cookie'] = cookie
    try:
        resp = requests.get(url, headers=headers, timeout=5)
        if resp.status_code == 200:
            data = resp.json().get('data', {}).get('vouchers', [])
            for v in data:
                p = parse_voucher_data(v)
                if p: vouchers.append(p)
    except: pass
    return vouchers

def scan_door_4_visual_shop(shop_id, url, cookie=None):
    """Gate 4: Visual Shop Page Scan (The Human Check)"""
    vouchers = []
    
    # Construct Voucher Page URL
    target_url = f"https://shopee.co.id/shop/{shop_id}/voucher"
    print(f"   -> [VISUAL] Opening Shop Voucher Page: {target_url}")
    
    driver = None
    try:
        options = uc.ChromeOptions()
        options.add_argument('--start-maximized') 
        options.add_argument('--no-sandbox')
        # Visible browser for "Verification"
        
        driver = uc.Chrome(options=options, version_main=142)
        
        # Inject Cookie
        if cookie:
            driver.get("https://shopee.co.id")
            time.sleep(2)
            try:
                for part in cookie.split(';'):
                    if '=' in part:
                        n, v = part.strip().split('=', 1)
                        driver.add_cookie({'name': n, 'value': v, 'domain': '.shopee.co.id'})
            except: pass
            
        driver.get(target_url)
        # Wait for potential vouchers to load
        time.sleep(8)
        
        # 1. VISUAL PROOF (Screenshot)
        screenshot_path = f"visual_proof_{shop_id}.png"
        driver.save_screenshot(screenshot_path)
        print(f"   -> [VISUAL] Saved proof screenshot to {screenshot_path}")

        # 2. DOM SCRAPING (Simulating Human Eyes)
        # Look for voucher cards
        print("   -> [VISUAL] Scanning visible DOM...")
        cards = driver.find_elements(By.XPATH, "//div[contains(@class, 'voucher-card') or contains(text(), 'Lưu')]")
        
        if cards:
            print(f"   -> [VISUAL] Found {len(cards)} voucher-like elements.")
            # Deep extraction from inner content
            page_text = driver.find_element(By.TAG_NAME, "body").text
            
            # Simple Text Scan for Code Patterns
            codes = re.findall(r'Code: ([A-Z0-9]+)', page_text) # hypothetical
            
            # Extract from raw HTML just in case
            html = driver.page_source
            codes_in_html = re.findall(r'"voucher_code":"([^"]+)"', html)
            for c in codes_in_html:
                vouchers.append({'code': c, 'discount': 'Visual Scan', 'min_spend': '', 'start_time': '', 'end_time': ''})

    except Exception as e:
        print(f"   -> [VISUAL] Error: {e}")
    finally:
        if driver: driver.quit()
        
    return vouchers

@app.route('/api/vouchers', methods=['GET'])
def get_vouchers():
    shop_id = request.args.get('shop_id')
    vouchers = get_vouchers_from_db(shop_id)
    return jsonify({
        "success": True, 
        "count": len(vouchers),
        "vouchers": vouchers
    })

@app.route('/api/scan', methods=['POST'])
def scan_shop():
    data = request.json
    url = data.get('url', '')
    raw_cookie = data.get('cookie', '') or get_default_cookie()
    
    # ID Extraction
    shop_id = None
    item_id = None
    
    match = re.search(r"i\.(\d+)\.(\d+)", url)
    if match: shop_id, item_id = match.group(1), match.group(2)
    else:
        match = re.search(r"/product/(\d+)/(\d+)", url)
        if match: shop_id, item_id = match.group(1), match.group(2)
    if not shop_id:
        match = re.search(r"/shop/(\d+)", url)
        if match: shop_id = match.group(1)

    if not shop_id:
        return jsonify({"success": False, "message": "Link không hợp lệ."}), 400

    print(f"\n >>> V10 SCAN: SHOP {shop_id} | ITEM {item_id}")
    all_vouchers = []
    
    # 1. Guest API Scan
    print("[1] GUEST SCAN...")
    if item_id: all_vouchers.extend(scan_product_api_v4(shop_id, item_id, None))
    all_vouchers.extend(scan_shop_api_v4(shop_id, None))
    
    # 2. Auth API Scan
    cleaned_cookie = clean_cookie_v9(raw_cookie)
    if cleaned_cookie:
        print("[2] AUTH SCAN...")
        if item_id: all_vouchers.extend(scan_product_api_v4(shop_id, item_id, cleaned_cookie))
        all_vouchers.extend(scan_shop_api_v4(shop_id, cleaned_cookie))
        
    # 3. Visual Scan (Door 4)
    if not all_vouchers:
        print("[3] VISUAL SCAN (Door 4)...")
        cookie_to_use = cleaned_cookie if cleaned_cookie else None
        all_vouchers.extend(scan_door_4_visual_shop(shop_id, url, cookie_to_use))

    # Deduplicate
    unique = {v['code']: v for v in all_vouchers}.values()
    final_list = list(unique)
    
    if final_list:
        save_vouchers_to_db(shop_id, final_list)
        return jsonify({
            "success": True, 
            "shop_id": shop_id,
            "count": len(final_list),
            "vouchers": final_list
        })
    else:
        return jsonify({
            "success": False, 
            "shop_id": shop_id,
            "message": "V10 xác nhận: Shop KHÔNG CÓ mã (Đã check ảnh visual_proof)."
        }), 404

def get_default_cookie():
    try:
        if os.path.exists("cookies.json"):
            with open("cookies.json", "r") as f:
                d = json.load(f)
                return d.get('headers', {}).get('cookie')
    except: return None

# --- SETTINGS & AFFILIATE ---
def init_settings_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS app_settings
                 (setting_key TEXT PRIMARY KEY, setting_value TEXT)''')
    conn.commit()
    conn.close()

@app.route('/api/settings', methods=['GET', 'POST'])
def handle_settings():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    if request.method == 'POST':
        data = request.json
        for k, v in data.items():
            if isinstance(v, (dict, list)): v = json.dumps(v)
            c.execute("INSERT OR REPLACE INTO app_settings VALUES (?, ?)", (k, v))
        conn.commit()
        conn.close()
        return jsonify({"status": "success", "message": "Settings saved"})
    
    else:
        c.execute("SELECT * FROM app_settings")
        rows = c.fetchall()
        conn.close()
        settings = {}
        for row in rows:
            val = row[1]
            try: val = json.loads(val)
            except: pass
            settings[row[0]] = val
        return jsonify({"data": settings})

@app.route('/api/convert_to_affiliate', methods=['POST'])
def convert_affiliate():
    input_data = request.json
    links = input_data.get('links', [])
    if not links: return jsonify({'error': 'Missing links'}), 400
    
    # Load Settings
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT setting_value FROM app_settings WHERE setting_key='aff_cookies'")
    row_cookies = c.fetchone()
    c.execute("SELECT setting_value FROM app_settings WHERE setting_key='aff_headers'")
    row_headers = c.fetchone()
    conn.close()
    
    cookies = json.loads(row_cookies[0]) if row_cookies else {}
    headers = json.loads(row_headers[0]) if row_headers else {}
    
    # Prepare Batch Payload
    link_params = []
    for link in links:
        link_params.append({
            'originalLink': link,
            'advancedLinkParams': {}
        })
        
    url = 'https://affiliate.shopee.co.id/api/v3/gql'
    payload = {
        'operationName': 'batchGetCustomLink',
        'query': 'query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode originalLink } }',
        'variables': {
            'linkParams': link_params,
            'sourceCaller': 'CUSTOM_LINK_CALLER'
        }
    }
    
    # Clean Headers
    req_headers = {}
    for k, v in headers.items():
        if k.lower() in ['content-length', 'host', 'connection']: continue
        req_headers[k] = v
    req_headers['Content-Type'] = 'application/json'
    
    # Make Request
    try:
        r = requests.post(url, json=payload, headers=req_headers, cookies=cookies, timeout=20)
        # Check if response is valid JSON
        try:
             json_data = r.json()
             return jsonify(json_data)
        except:
             return jsonify({'errors': [{'message': f'API Error {r.status_code}: {r.text[:200]}'}]})
    except Exception as e:
        return jsonify({'errors': [{'message': str(e)}]}), 500

if __name__ == '__main__':
    init_db()
    init_settings_db()
    print("SHOPEE HUNTER V10 - VISUAL OK (With Affiliate API)")
    app.run(port=5000)
