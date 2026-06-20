"""
SHOPEE VOUCHER HUNTER V12 - INTERACTIVE SCANNER
-----------------------------------------------
1. Opens Browser.
2. WAITS for you to login and scroll to vouchers.
3. SCANS everything (JSON + HTML).
"""
import undetected_chromedriver as uc
from selenium.webdriver.common.by import By
import time
import json
import re
import os
import sys
import sqlite3

# Color codes for terminal
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
RESET = '\033[0m'

def print_banner():
    print(f"{GREEN}================================================{RESET}")
    print(f"{GREEN}    SHOPEE VOUCHER HUNTER V13 (SNIPER MODE){RESET}")
    print(f"{GREEN}================================================{RESET}")
    print("1. Chrome will open.")
    print("2. LOGIN manually if needed.")
    print("3. Navigate to the product/voucher page.")
    print("4. Press ENTER in this terminal to SCAN.")
    print("------------------------------------------------")

def scan_shop(shop_url):
    print(f"{YELLOW}[*] Initializing Browser with Persistent Profile...{RESET}")
    
    profile_path = os.path.join(os.getcwd(), "chrome_profile")
    if not os.path.exists(profile_path):
        os.makedirs(profile_path)
        
    options = uc.ChromeOptions()
    options.add_argument(f'--user-data-dir={profile_path}')
    options.add_argument('--no-sandbox')
    options.add_argument('--start-maximized')
    options.add_argument('--disable-gpu') # Stability
    
    driver = uc.Chrome(options=options, version_main=142) 
    driver.set_page_load_timeout(60) # Prevent long load hangs

    try:
        print(f"{YELLOW}[*] Navigating to: {shop_url}{RESET}")
        driver.get(shop_url)
        
        # INTERACTIVE WAIT
        print(f"{GREEN}================================================{RESET}")
        print(f"{GREEN}    ACTION REQUIRED: {RESET}")
        print(f"{GREEN}    1. Browser is open.{RESET}")
        print(f"{GREEN}    2. Please LOGIN if requested.{RESET}")
        print(f"{GREEN}    3. Ensure you are on the Voucher/Product Page.{RESET}")
        print(f"{GREEN}    4. Scroll down to make sure vouchers are loaded.{RESET}")
        print(f"{GREEN}================================================{RESET}")
        input(f"{YELLOW}>>> PRESS ENTER HERE WHEN READY TO SCAN <<<{RESET}")
        
        # 2. Extract Data (V13 SNIPER MODE)
        
        # A. VISIBLE TEXT SCAN (Fast JS Execution)
        print(f"{YELLOW}[*] V13 Sniper Scan (Visible Text - JS)...{RESET}")
        
        # 2. Extract Data (V15 HYBRID MODE)
        print(f"{YELLOW}[*] V15 Hybrid Scan (DOM + Auth API)...{RESET}")
        
        vouchers = []
        unique_codes = set()
        
        # --- A. AUTHENTICATED API SCAN (The Golden Key) ---
        print(f"{YELLOW}[*] Extracting Cookies for API Injection...{RESET}")
        
        # 1. Get Cookies from Driver
        selenium_cookies = driver.get_cookies()
        formatted_cookie = "; ".join([f"{c['name']}={c['value']}" for c in selenium_cookies])
        
        # 2. Import API Functions (Dynamic Import to avoid global issues)
        try:
            sys.path.append(os.getcwd())
            from voucher_server import scan_shop_api_v4, scan_product_api_v4
            
            # Get IDs
            sid = "unknown"
            iid = "unknown"
            
            match = re.search(r"i\.(\d+)\.(\d+)", driver.current_url)
            if match: 
                sid, iid = match.group(1), match.group(2)
            else:
                match = re.search(r"i\.(\d+)", driver.current_url)
                if match: sid = match.group(1)

            if sid != "unknown":
                print(f"{YELLOW}[*] API Scan for Shop {sid} (Authenticated)...{RESET}")
                
                # Call Shop API
                api_shop_vouchers = scan_shop_api_v4(sid, formatted_cookie)
                for v in api_shop_vouchers:
                    code = v.get('code')
                    if code and code not in unique_codes:
                        unique_codes.add(code)
                        vouchers.append({'code': code, 'source': 'API_AUTH_SHOP', 'discount': v.get('discount', '')})
                
                # Call Product API (if Item ID exists)
                if iid != "unknown":
                     print(f"{YELLOW}[*] API Scan for Item {iid} (Authenticated)...{RESET}")
                     api_prod_vouchers = scan_product_api_v4(sid, iid, formatted_cookie)
                     for v in api_prod_vouchers:
                        code = v.get('code')
                        if code and code not in unique_codes:
                            unique_codes.add(code)
                            vouchers.append({'code': code, 'source': 'API_AUTH_PROD', 'discount': v.get('discount', '')})
                            
        except Exception as e:
            print(f"{RED}[!] API Scan Error: {e}{RESET}")

        # --- B. VISIBLE TEXT FALLBACK ---
        print(f"{YELLOW}[*] Visible Text Scan...{RESET}")
        visible_text = driver.execute_script("return document.body.innerText || document.documentElement.innerText;")
        if not visible_text: 
             try: visible_text = driver.find_element(By.TAG_NAME, "body").text
             except: visible_text = ""
        
        normalized_text = visible_text.replace('\n', ' ').replace('\r', '')
        candidates = re.findall(r'\b[A-Z0-9]{5,20}\b', normalized_text)
        
        junk = {'SHOPEE', 'VOUCHER', 'DISCOUNT', 'SHIPPING', 'DELIVERY'}
        for code in candidates:
            if len(code) > 4 and code not in junk and code not in unique_codes:
                 if any(c.isdigit() for c in code) and any(c.isalpha() for c in code):
                    unique_codes.add(code)
                    vouchers.append({'code': code, 'source': 'VISIBLE_TEXT', 'discount': '?'})

        if vouchers:
            print(f"\n{GREEN}[SUCCESS] V15 Found Vouchers:{RESET}")
            
            import sqlite3
            conn = sqlite3.connect("shopee_vouchers.db")
            c = conn.cursor()
            c.execute('''CREATE TABLE IF NOT EXISTS vouchers
                         (shop_id TEXT, code TEXT, discount TEXT, min_spend TEXT, 
                         start_time TEXT, end_time TEXT, PRIMARY KEY (shop_id, code))''')
            
            for v in vouchers:
                code = v['code']
                src = v['source']
                disc = v['discount']
                print(f" - {code} ({disc}) [{src}]")
                c.execute("INSERT OR REPLACE INTO vouchers (shop_id, code, discount) VALUES (?, ?, ?)", (sid, code, disc))
            
            conn.commit()
            conn.close()
            print(f"\n{GREEN}[DB] Saved to database.{RESET}")
            
        else:
            print(f"\n{RED}[FAILURE] No codes found.{RESET}")

    except Exception as e:
        print(f"{RED}[ERROR] {e}{RESET}")
        import traceback
        traceback.print_exc() 
        
    finally:
        print(f"{YELLOW}[*] Browser stays open. Close manually.{RESET}")
        try:
             while True: time.sleep(1)
        except KeyboardInterrupt:
             driver.quit()

if __name__ == "__main__":
    print_banner()
    default_link = "https://shopee.co.id/product/886718865/28110915884"
    url = input(f"Enter Shop/Product Link (Press Enter for default): ").strip()
    if not url: url = default_link
    scan_shop(url)
