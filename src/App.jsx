import React, { useState, useEffect } from 'react';
import { Search, ShoppingBag, Clock, Copy, ExternalLink, AlertCircle, Upload, FileJson, Terminal, X, Check, Eye, Trash2, Filter, ChevronDown, ChevronUp, AlertTriangle, Database, MousePointer, Code, Calculator, ArrowDownCircle, Loader, StopCircle, Download, User, Crown, Save, Menu, ChevronLeft, ChevronRight, LayoutList, Plus, Settings, Flame, Store, Leaf, Shirt, Heart, Sparkles, Zap, Ticket } from 'lucide-react';
import * as XLSX from 'xlsx';
import Login from './Login';
import AdminDashboard from './AdminDashboard';
import CommunityBubble from './CommunityBubble';
import AffiliateBubble from './AffiliateBubble';
import ShopeeVoucherTool from './ShopeeVoucherTool';
import { useToast } from './CuteToast';
import { API_BASE_URL } from './config';

const TimeDisplay = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 50); // Use 50ms for performance balance
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0').slice(0, 2); // Show 2 digits
    return `${h}:${m}:${s}.${ms}`;
  };

  return <span>{formatTime(time)}</span>;
};

const App = () => {
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [viewMode, setViewMode] = useState('input');
  const [priceFilter, setPriceFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 60; // Increased for better grid filling on desktop
  const [notification, setNotification] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [filterDeepDiscount, setFilterDeepDiscount] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [publicBatchId, setPublicBatchId] = useState(null);
  const { showToast } = useToast();

  // Auth State
  // Auth State - Persist Login
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('shopee_hunter_user');
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Failed to parse user data from localStorage:', error);
      localStorage.removeItem('shopee_hunter_user'); // Clean up corrupted data
      return null;
    }
  }); // { username, rank }
  const [showLogin, setShowLogin] = useState(false); // Mặc định KHÔNG hiện popup login

  // Admin & DB State
  const [showAdmin, setShowAdmin] = useState(false);
  const [dbBatches, setDbBatches] = useState([]);
  const [loadingBatch, setLoadingBatch] = useState(false);
  const [activeBatchId, setActiveBatchId] = useState(null); // Track active batch
  const [currentDataName, setCurrentDataName] = useState("Chưa có dữ liệu"); // Track data source name
  const [isSidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768); // Auto open on desktop
  const [showDataSelector, setShowDataSelector] = useState(false); // Data selector dropdown
  const [mainTab, setMainTab] = useState('flash'); // 'flash' or 'voucher' - Main content tab

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);




  // Script v18: INTERCEPTOR PRO
  const interceptorScript = `(function(){var c=[];var scrollInterval;var lastCount=0;var stuckTimer=0;function processData(url,data){try{var items=[];if(data&&data.data&&data.data.items)items=data.data.items;else if(data&&data.items)items=data.items;else if(data&&data.data&&Array.isArray(data.data))items=data.data;if(items.length){c.push.apply(c,items);updateUI(c.length);console.log('✅ Bắt được',items.length,'sản phẩm')}}catch(e){}}var oldFetch=window.fetch;window.fetch=function(){var args=arguments;return oldFetch.apply(this,args).then(function(r){var url=args[0]?args[0].toString():'';if(url.indexOf('flash_sale')>-1||url.indexOf('get_items')>-1||url.indexOf('search_items')>-1||url.indexOf('batch')>-1||url.indexOf('rcmd')>-1||url.indexOf('item')>-1){r.clone().json().then(function(d){processData(url,d)}).catch(function(){})}return r})};var oldXHR=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,url){this._url=url;return oldXHR.apply(this,arguments)};var oldSend=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(){var xhr=this;var url=xhr._url||'';xhr.addEventListener('load',function(){if(url.indexOf('flash_sale')>-1||url.indexOf('get_items')>-1||url.indexOf('search_items')>-1||url.indexOf('batch')>-1||url.indexOf('rcmd')>-1||url.indexOf('item')>-1){try{var d=JSON.parse(xhr.responseText);processData(url,d)}catch(e){}}});return oldSend.apply(this,arguments)};function createUI(){var d=document.createElement('div');d.id='hunter-ui';d.style.cssText='position:fixed;bottom:20px;left:20px;z-index:2147483647;display:flex;gap:10px;align-items:center;font-family:sans-serif;flex-wrap:wrap;max-width:320px;';var b1=document.createElement('button');b1.id='btn-scroll';b1.innerHTML='🌪️ BẮT ĐẦU HÚT';b1.style.cssText='background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#fff;padding:12px 18px;border-radius:25px;border:none;font-weight:bold;cursor:pointer;box-shadow:0 4px 15px rgba(102,126,234,0.4);font-size:14px;flex:1;';b1.onclick=startHumanScroll;var bStop=document.createElement('button');bStop.id='btn-stop';bStop.innerHTML='⛔ DỪNG';bStop.style.cssText='background:#e53935;color:#fff;padding:12px 18px;border-radius:25px;border:none;font-weight:bold;cursor:pointer;box-shadow:0 4px 15px rgba(229,57,53,0.4);display:none;font-size:14px;';bStop.onclick=stopScrolling;var b2=document.createElement('button');b2.id='btn-download';b2.innerHTML='📥 0 SẢN PHẨM';b2.style.cssText='background:linear-gradient(135deg,#11998e 0%,#38ef7d 100%);color:#fff;padding:14px 20px;border-radius:25px;border:none;font-weight:900;cursor:pointer;box-shadow:0 4px 15px rgba(56,239,125,0.4);font-size:15px;width:100%;margin-top:8px;';b2.onclick=downloadData;d.appendChild(b1);d.appendChild(bStop);d.appendChild(b2);document.body.appendChild(d);updateUI(0)}function updateUI(n){var b=document.getElementById('btn-download');if(b){b.innerHTML='📥 '+n+' SẢN PHẨM - TẢI NGAY';if(n>lastCount){b.style.transform='scale(1.05)';setTimeout(function(){b.style.transform='scale(1)'},300)}lastCount=n}}function stopScrolling(){clearInterval(scrollInterval);var b=document.getElementById('btn-scroll');var bStop=document.getElementById('btn-stop');if(b){b.innerHTML='🌪️ HÚT TIẾP';b.style.display='block'}if(bStop)bStop.style.display='none'}function startHumanScroll(){var b=document.getElementById('btn-scroll');var bStop=document.getElementById('btn-stop');if(b)b.style.display='none';if(bStop)bStop.style.display='block';var prevHeight=0;stuckTimer=0;scrollInterval=setInterval(function(){window.scrollBy({top:400,behavior:'smooth'});var curHeight=document.documentElement.scrollHeight;if(curHeight===prevHeight){stuckTimer++;var btns=document.querySelectorAll('button,a,[role=button]');for(var i=0;i<btns.length;i++){var txt=(btns[i].innerText||'').toLowerCase();if(txt.includes('xem th')||txt.includes('load')||txt.includes('more')||txt.includes('thêm')){btns[i].click();console.log('👆 Đã bấm:',btns[i].innerText);stuckTimer=0;break}}if(stuckTimer>30){stopScrolling();alert('✅ HOÀN TẤT!\\n\\nĐã hút được '+c.length+' sản phẩm.\\nBấm nút XANH LÁ để tải về.')}}else{stuckTimer=0;prevHeight=curHeight}},300)}function downloadData(){if(!c.length){alert('⚠️ Chưa có dữ liệu!\\n\\n1. Bấm nút TÍM để bắt đầu hút.\\n2. Chờ nó cuộn xuống cuối trang.\\n3. Rồi mới bấm nút này.');return}var b=new Blob([JSON.stringify({items:c},null,2)],{type:'application/json'});var l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='shopee_v18_'+c.length+'_items.json';document.body.appendChild(l);l.click();document.body.removeChild(l);alert('✅ Đã tải '+c.length+' sản phẩm!')}if(!document.getElementById('hunter-ui'))createUI();console.clear();console.log('%c🚀 Flash Sale Vuvumiu INTERCEPTOR PRO','color:#fff;background:linear-gradient(135deg,#667eea,#764ba2);padding:15px 25px;font-size:18px;border-radius:10px');console.log('%c✅ Đã hook fetch + XHR','color:#38ef7d;font-size:14px');alert('🚀 Flash Sale Vuvumiu SẴN SÀNG!\\n\\n1. Bấm nút TÍM để bắt đầu\\n2. Tool sẽ tự cuộn và hút dữ liệu\\n3. Bấm nút XANH LÁ để tải về');})();`;


  // Script v3.7: PRO CONTROL với Slider tốc độ (Full Vietnamese)
  const advancedScript = `(function(){'use strict';const CONFIG={scrollSpeed:800,scrollInterval:300,stuckThreshold:100,autoSaveInterval:5000,version:'v3.7 Adjustable Speed'};let products=[];let scrollInterval=null;let autoSaveInterval=null;let stats={totalScroll:0,lastCount:0,stuckCounter:0};const oldUI=document.getElementById('hunter-ui-v3');if(oldUI)oldUI.remove();loadFromStorage();hookFetch();hookXHR();function hookFetch(){const originalFetch=window.fetch;window.fetch=function(...args){return originalFetch.apply(this,args).then(response=>{const url=args[0]?.toString()||'';if(isFlashSaleURL(url)){response.clone().json().then(data=>processData(url,data)).catch(()=>{})}return response})}}function hookXHR(){const originalOpen=XMLHttpRequest.prototype.open;const originalSend=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(method,url){this._interceptUrl=url;return originalOpen.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){this.addEventListener('load',function(){const url=this._interceptUrl||'';if(isFlashSaleURL(url)){try{const data=JSON.parse(this.responseText);processData(url,data)}catch(e){}}});return originalSend.apply(this,arguments)}}function isFlashSaleURL(url){return(url.includes('flash_sale')||url.includes('get_items'))&&!url.includes('mall')&&!url.includes('shop')&&!url.includes('official')}function processData(url,data){try{let items=[];if(data?.data?.items)items=data.data.items;else if(data?.items)items=data.items;else if(data?.data?.item_brief_list)items=data.data.item_brief_list;else if(data?.data&&Array.isArray(data.data))items=data.data;if(items.length){const newItems=items.filter(item=>{const id=item.itemid||item.item_id||item.id;if(item.is_official_shop||item.is_mall||item.shopee_verified)return false;return!products.some(p=>(p.itemid||p.item_id||p.id)===id)});if(newItems.length){products.push(...newItems);updateUI();stats.stuckCounter=0;console.log('✅ +'+newItems.length+' sản phẩm')}}}catch(e){}}function saveToStorage(){try{localStorage.setItem('shopee_hunter_flash',JSON.stringify({products,stats}))}catch(e){}}function loadFromStorage(){try{const saved=localStorage.getItem('shopee_hunter_flash');if(saved){const data=JSON.parse(saved);products=data.products||[];stats=data.stats||stats}}catch(e){}}function createUI(){const div=document.createElement('div');div.id='hunter-ui-v3';div.innerHTML='<div style="background:linear-gradient(135deg, #2c3e50, #4ca1af); color:white; padding:20px; border-radius:16px; width:450px; font-family:Segoe UI, sans-serif; box-shadow:0 15px 50px rgba(0,0,0,0.5); border: 3px solid rgba(255,255,255,0.2);"><div style="display:flex; justify-content:space-between; margin-bottom:15px; align-items:center;"><b style="font-size: 20px; text-transform:uppercase; letter-spacing:1px;">🔥 Hunter v3.7</b><span style="background:#e74c3c; padding:4px 8px; border-radius:6px; font-size:12px; font-weight:bold;">Pro Control</span></div><div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px; text-align:center;"><div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:10px; border: 1px solid rgba(255,255,255,0.1);"><small style="opacity:0.8; font-size:12px; text-transform:uppercase;">Sản phẩm</small><br><b id="st-prod" style="font-size:28px; line-height:1.2; color:#2ecc71;">'+products.length+'</b></div><div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:10px; border: 1px solid rgba(255,255,255,0.1);"><small style="opacity:0.8; font-size:12px; text-transform:uppercase;">Trạng thái</small><br><span id="st-status" style="font-size:14px; font-weight:600; line-height:1.2; display:block; padding-top:8px; color:#f1c40f;">Sẵn sàng</span></div></div><div style="background:rgba(0,0,0,0.2); padding:10px; border-radius:8px; margin-bottom:15px; display:flex; align-items:center; gap:10px;"><span style="font-size:20px;">⚡</span><div style="flex:1;"><div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px; opacity:0.8;"><span>Nhanh (100ms)</span><span id="speed-label">Hiện tại: '+CONFIG.scrollInterval+'ms</span><span>Chậm (1000ms)</span></div><input type="range" id="speed-slider" min="100" max="1000" step="50" value="'+CONFIG.scrollInterval+'" style="width:100%; cursor:pointer;"></div></div><div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;"><button id="btn-run" style="grid-column:1/-1; padding:15px; background:linear-gradient(to right, #11998e, #38ef7d); border:none; color:white; font-weight:bold; font-size:16px; border-radius:8px; cursor:pointer; box-shadow: 0 4px 0 #27ae60; text-transform:uppercase;">🚀 CHẠY MỚI (Xóa cũ)</button><button id="btn-resume" style="display:none; padding:15px; background:#f39c12; border:none; color:white; font-weight:bold; font-size:16px; border-radius:8px; cursor:pointer; box-shadow: 0 4px 0 #d35400; text-transform:uppercase;">▶ TIẾP TỤC</button><button id="btn-pause" style="display:none; padding:15px; background:#e74c3c; border:none; color:white; font-weight:bold; font-size:16px; border-radius:8px; cursor:pointer; box-shadow: 0 4px 0 #c0392b; text-transform:uppercase;">⏸ TẠM DỪNG</button><button id="btn-json" style="padding:12px; background:#3498db; border:none; color:white; font-weight:bold; font-size:13px; border-radius:8px; cursor:pointer;">📥 Tải JSON</button><button id="btn-clear" style="padding:12px; background:#7f8c8d; border:none; color:white; font-weight:bold; font-size:13px; border-radius:8px; cursor:pointer;">🗑️ Xóa</button></div></div>';div.style.position='fixed';div.style.bottom='30px';div.style.right='30px';div.style.zIndex='2147483647';document.body.appendChild(div);document.getElementById('btn-run').onclick=startNewSession;document.getElementById('btn-pause').onclick=pauseLoop;document.getElementById('btn-resume').onclick=resumeLoop;document.getElementById('btn-json').onclick=function(){download('json')};document.getElementById('btn-clear').onclick=clear;const slider=document.getElementById('speed-slider');slider.oninput=function(){CONFIG.scrollInterval=parseInt(this.value);document.getElementById('speed-label').textContent='Hiện tại: '+this.value+'ms';if(scrollInterval){clearInterval(scrollInterval);runLoop()}}}function updateUI(){const el=document.getElementById('st-prod');if(el)el.textContent=products.length}function startNewSession(){products=[];stats={totalScroll:0,lastCount:0,stuckCounter:0};localStorage.removeItem('shopee_hunter_flash');saveToStorage();updateUI();console.clear();console.log('✨ Đã Reset dữ liệu. Bắt đầu phiên mới!');toggleButtons('running');document.getElementById('st-status').textContent='Đang chạy...';resumeLoop()}function pauseLoop(){clearInterval(scrollInterval);clearInterval(autoSaveInterval);scrollInterval=null;toggleButtons('paused');document.getElementById('st-status').textContent='Đã tạm dừng';document.getElementById('st-status').style.color='#f39c12';saveToStorage()}function resumeLoop(){toggleButtons('running');document.getElementById('st-status').textContent='Đang càn quét...';document.getElementById('st-status').style.color='#2ecc71';autoSaveInterval=setInterval(saveToStorage,CONFIG.autoSaveInterval);runLoop()}function toggleButtons(state){const btnRun=document.getElementById('btn-run');const btnPause=document.getElementById('btn-pause');const btnResume=document.getElementById('btn-resume');if(state==='running'){btnRun.style.display='none';btnResume.style.display='none';btnPause.style.display='block'}else if(state==='paused'){btnRun.style.display='block';btnResume.style.display='block';btnPause.style.display='none'}}function runLoop(){document.addEventListener('click',e=>{if(e.target.closest('a')){e.preventDefault();e.stopPropagation()}},true);scrollInterval=setInterval(()=>{const buttons=document.querySelectorAll('button, div[role="button"]');for(let btn of buttons){const txt=btn.innerText.toLowerCase();if((txt.includes('xem thêm')||txt.includes('tải thêm')||txt.includes('more'))&&btn.offsetParent){btn.click()}}try{const wheelEvt=new WheelEvent('wheel',{deltaY:2000,bubbles:true});window.dispatchEvent(wheelEvt);document.body.dispatchEvent(wheelEvt)}catch(e){}const allElements=document.querySelectorAll('div, main, section, ul');window.scrollBy(0,CONFIG.scrollSpeed);if(window.scrollY+window.innerHeight<document.body.scrollHeight){window.scrollTo(0,document.body.scrollHeight)}for(let el of allElements){if(el.scrollHeight>el.clientHeight&&el.clientHeight>0){if(el.scrollTop+el.clientHeight<el.scrollHeight-50){el.scrollTop+=CONFIG.scrollSpeed;el.dispatchEvent(new Event('scroll',{bubbles:true}))}}}let currentLen=products.length;if(currentLen===stats.lastCount){stats.stuckCounter++;document.getElementById('st-status').textContent='Đợi tải... '+stats.stuckCounter;if(stats.stuckCounter%10===0){window.scrollBy(0,-300);setTimeout(()=>window.scrollBy(0,300),100)}if(stats.stuckCounter>CONFIG.stuckThreshold){pauseLoop();alert('✅ Đã xong (hoặc mạng lag)! Thu được '+products.length+' sản phẩm.\\nBạn có thể bấm TIẾP TỤC để thử quét lại.')}}else{stats.stuckCounter=0;stats.lastCount=currentLen;document.getElementById('st-status').textContent='Đang tải hàng...'}updateUI()},CONFIG.scrollInterval)}function download(type){if(!products.length)return alert('Chưa có dữ liệu');const data=JSON.stringify({items:products},null,2);const blob=new Blob([data],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='flash_sale_'+products.length+'.json';a.click()}function clear(){if(confirm('Xóa hết dữ liệu hiện tại?')){products=[];localStorage.removeItem('shopee_hunter_flash');updateUI()}}createUI()})();`;


  const getRealPrice = (rawPrice) => {
    if (!rawPrice) return 0;
    if (rawPrice > 5000000) return rawPrice / 100000; // Raw Shopee (>50VND)
    return rawPrice; // Already normalized
  };

  const formatPrice = (price) => {
    if (!price || price === 0) return "Đang cập nhật";
    const real = getRealPrice(price);
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(real);
  };

  const getGodModePrice = (item) => {
    let priceCandidates = [];
    let method = "unknown";

    if (item.flash_sale_price > 0) priceCandidates.push(item.flash_sale_price);
    if (item.promotion_price > 0) priceCandidates.push(item.promotion_price);

    if (item.item_basic) {
      if (item.item_basic.flash_sale_price > 0) priceCandidates.push(item.item_basic.flash_sale_price);
      if (item.item_basic.price_min > 0) priceCandidates.push(item.item_basic.price_min);
    }

    if (item.models && Array.isArray(item.models) && item.models.length > 0) {
      item.models.forEach(model => {
        if (model.price > 0) priceCandidates.push(model.price);
        if (model.flash_sale_price > 0) priceCandidates.push(model.flash_sale_price);
      });
    }

    let foundPrice = 0;
    if (priceCandidates.length > 0) {
      foundPrice = Math.min(...priceCandidates);
      method = "found";
    }

    if (foundPrice === 0) {
      const originalPrice = item.price_before_discount || (item.item_basic && item.item_basic.price_before_discount) || 0;
      let discountPercent = 0;

      const discountRaw = item.discount || item.raw_discount || (item.item_basic && item.item_basic.discount) || "0";
      if (typeof discountRaw === 'string') {
        discountPercent = parseInt(discountRaw.replace('%', ''), 10);
      } else if (typeof discountRaw === 'number') {
        discountPercent = discountRaw;
      } else {
        // Fallback for other types
        discountPercent = parseInt(String(discountRaw).replace('%', ''), 10) || 0;
      }

      if (originalPrice > 0 && discountPercent > 0) {
        const calculated = originalPrice * ((100 - discountPercent) / 100);
        foundPrice = Math.round(calculated / 100000) * 100000;
        method = "calculated";
      }
    }

    if (foundPrice === 0) {
      if (item.price > 0) foundPrice = item.price;
      else if (item.price_min > 0) foundPrice = item.price_min;
      else if (item.item_basic && item.item_basic.price > 0) foundPrice = item.item_basic.price;
      method = "original";
    }

    return { price: foundPrice, method };
  };

  const showNotification = (msg, isError = false) => {
    showToast(msg, isError ? 'error' : 'success');
  };

  const findItemsArray = (obj) => {
    if (!obj || typeof obj !== 'object') return null;
    if (Array.isArray(obj)) {
      if (obj.length > 0 && (obj[0].itemid || obj[0].item_id || obj[0].name)) return obj;
      for (let item of obj) {
        const found = findItemsArray(item);
        if (found) return found;
      }
      return null;
    }
    if (obj.items && Array.isArray(obj.items)) return findItemsArray(obj.items);
    if (obj.data) return findItemsArray(obj.data);
    for (let key in obj) {
      if (typeof obj[key] === 'object') {
        const found = findItemsArray(obj[key]);
        if (found) return found;
      }
    }
    return null;
  };

  const processData = (data) => {
    try {
      let rawItems = findItemsArray(data);
      if (!rawItems || rawItems.length === 0) throw new Error("Không tìm thấy danh sách sản phẩm.");

      let processedItems = rawItems.map(item => {
        let finalItem = item.item_basic ? { ...item, ...item.item_basic } : item;
        finalItem.itemid = finalItem.itemid || finalItem.item_id;
        finalItem.shopid = finalItem.shopid || finalItem.shop_id;

        const { price, method } = getGodModePrice(finalItem);
        finalItem.finalPrice = price;
        finalItem.priceMethod = method;
        finalItem.sold = finalItem.historical_sold || finalItem.sold || finalItem.sold_quantity || 0;

        return finalItem;
      }).filter(item => item && item.itemid);

      const uniqueItemsMap = new Map();
      processedItems.forEach(item => {
        // Fix: Use Composite Key (Item ID + Model ID) to preserve variants
        // Some flash sale items have different models (sizes/colors) with different prices
        const modelId = item.modelid || item.model_id || 0;
        const id = `${item.itemid}_${modelId}`;
        if (!uniqueItemsMap.has(id)) {
          uniqueItemsMap.set(id, item);
        } else {
          const existing = uniqueItemsMap.get(id);
          if ((existing.finalPrice === 0 && item.finalPrice > 0) ||
            (item.finalPrice > 0 && item.finalPrice < existing.finalPrice)) {
            uniqueItemsMap.set(id, item);
          }
        }
      });

      const finalItems = Array.from(uniqueItemsMap.values());

      finalItems.sort((a, b) => {
        if (a.finalPrice === 0) return 1;
        if (b.finalPrice === 0) return -1;
        return a.finalPrice - b.finalPrice;
      });

      setItems(finalItems);
      setFilteredItems(finalItems);
      setViewMode('dashboard');
      showNotification(`✅ V17: Đã nhập thành công ${finalItems.length} deal!`);
    } catch (error) {
      showNotification(`❌ Lỗi: ${error.message}`, true);
    } finally {
      setLoading(false);
    }
  };

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;
    setLoading(true);

    const readFile = (file) => {
      return new Promise((resolve) => {
        if (file.name.endsWith('.js')) {
          resolve([]); // Skip JS files
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const json = JSON.parse(e.target.result);
            const items = findItemsArray(json) || [];
            resolve(items);
          } catch (err) {
            console.error(err);
            resolve([]);
          }
        };
        reader.readAsText(file);
      });
    };

    const promises = Array.from(files).map(readFile);
    const results = await Promise.all(promises);

    let totalItems = [];
    results.forEach(items => totalItems.push(...items));

    if (totalItems.length > 0) {
      if (files.length > 1) {
        showNotification(`⏳ Đang gộp ${files.length} file... (${totalItems.length} mục)`);
        setCurrentDataName(`Gộp ${files.length} file (${files[0].name.substring(0, 15)}...)`);
      } else {
        setCurrentDataName(files[0].name);
      }
      processData({ data: totalItems });
    } else {
      showNotification("❌ Không tìm thấy dữ liệu hợp lệ trong các file!", true);
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    handleFiles(e.target.files);
  };

  const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); if (e.type === "dragenter" || e.type === "dragover") setDragActive(true); else if (e.type === "dragleave") setDragActive(false); };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const loadDemoData = () => {
    const demo = [
      { itemid: 1, name: "Ốp lưng (Giá hiện sẵn)", finalPrice: 100000000, price_before_discount: 1500000000, image: "vn-11134207-7r98o-lm4a6p2a6p2a6p", shopid: 123, priceMethod: 'found' },
      { itemid: 2, name: "Dây tóc (Giá ẩn, Tính từ % giảm)", price: 0, price_before_discount: 10000000000, discount: "99%", raw_discount: 99, image: "vn-11134207-7r98o-lm4a6p2a6p2a6q", shopid: 124 },
      { itemid: 4, name: "Deal 0đ cứng đầu (Tính toán force)", price: 0, flash_sale_price: 0, price_before_discount: 20000000000, discount: "50%", image: "vn-11134207-7r98o-lm4a6p2a6p2a6s", shopid: 126 },
      { itemid: 5, name: "Deal tận đáy trang (Cần cuộn thông minh)", finalPrice: 9000000000, price_before_discount: 18000000000, image: "vn-11134207-7r98o-lm4a6p2a6p2a6t", shopid: 127 },
    ].map(i => {
      if (i.finalPrice) return i;
      const { price, method } = getGodModePrice(i);
      return { ...i, finalPrice: price, priceMethod: method };
    });

    setItems(demo);
    setFilteredItems(demo);
    setViewMode('dashboard');
    showNotification("Đã tải dữ liệu mẫu v17!");
  };

  // --- DATABASE LOGIC ---
  const loadBatches = async () => {
    try {
      // 1. Get Batches
      const resBatches = await fetch(`${API_BASE_URL}/get_batches.php`);
      const dataBatches = await resBatches.json();

      if (dataBatches.status === 'success') {
        const batchList = dataBatches.data;
        // Sort explicitly by ID ASC (Oldest first)
        const sortedBatches = [...batchList].sort((a, b) => a.id - b.id);
        setDbBatches(batchList);

        // Find public batch from column
        const pinnedBatch = sortedBatches.find(b => b.is_public == 1);
        const pinnedId = pinnedBatch ? pinnedBatch.id : null;
        if (pinnedId) setPublicBatchId(pinnedId);

        if (items.length === 0 && sortedBatches.length > 0) {
          // Default: Load pinned. If none, load Oldest.
          const targetBatch = pinnedBatch || sortedBatches[0];
          const targetId = targetBatch.id;

          loadFromDatabase(targetId, targetBatch.batch_name);
          setActiveBatchId(targetId);
        }
      }
    } catch (e) {
      console.error("Lỗi tải batch:", e);
    }
  };

  useEffect(() => { loadBatches(); }, []);

  const saveToDatabase = async () => {
    if (items.length === 0) return;
    const name = prompt("Đặt tên cho đợt lưu này (Ví dụ: Chiều 9/12):");
    if (!name) return;

    setLoading(true);
    try {
      // Optmization: Minimize data size
      const optimizedItems = items.map(item => ({
        itemid: item.itemid,
        shopid: item.shopid,
        name: item.name,
        image: item.image,
        price: item.price,
        price_min: item.price_min,
        price_max: item.price_max,
        price_before_discount: item.price_before_discount,
        discount: item.discount,
        show_discount: item.show_discount,
        raw_discount: item.raw_discount,
        sold: item.sold,
        historical_sold: item.historical_sold,
        stock: item.stock,
        rating_star: item.rating_star,
        item_status: item.item_status,
        flash_sale_price: item.flash_sale_price,
        promotion_price: item.promotion_price,
        models: item.models ? item.models.map(m => ({
          modelid: m.modelid,
          name: m.name,
          price: m.price,
          stock: m.stock,
          flash_sale_price: m.flash_sale_price
        })) : [],
        // Preserve Link Info
        link: item.link,
        affiliate_link: item.affiliate_link,
        // Calculated fields
        finalPrice: item.finalPrice,
        priceMethod: item.priceMethod
      }));

      const res = await fetch(`${API_BASE_URL}/save_products.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch_name: name, items: optimizedItems })
      });
      const data = await res.json();
      if (data.status === 'success') {
        showNotification(data.message);
        loadBatches(); // Refresh list
      } else {
        showNotification("❌ Lỗi: " + data.message, true);
      }
    } catch (e) {
      showNotification("❌ Lỗi kết nối Server lưu trữ!", true);
    } finally {
      setLoading(false);
    }
  };

  const loadFromDatabase = async (batchId, batchName = null) => {
    if (!batchId) return;
    setLoadingBatch(true);

    // Helper to get display name
    const getDisplayName = () => {
      if (batchName) return batchName;
      const found = dbBatches.find(b => parseInt(b.id) === parseInt(batchId));
      return found ? found.batch_name : `Batch #${batchId}`;
    };

    // CACHE STRATEGY: Check LocalStorage first
    const cacheKey = `shopee_batch_v2_${batchId}`;
    const cached = localStorage.getItem(cacheKey);
    let cacheHitName = null;

    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        // Handle New Format vs Old Format
        const items = Array.isArray(parsed) ? parsed : parsed.items;
        const name = Array.isArray(parsed) ? null : parsed.batch_name;

        processData({ data: { items: items } });

        // If we have a name in cache, use it immediately
        if (name) {
          setCurrentDataName(name);
          cacheHitName = name;
          showNotification(`⚡ Đã tải: ${name} `, false);
        } else {
          // Old format or no name => Fallback but fetch will update it
          setCurrentDataName(getDisplayName());
          showNotification(`⚡ Đã tải dữ liệu cũ (đang cập nhật tên...)`, false);
        }

        setLoadingBatch(false);

        // Silent re-fetch to ensure freshness & upgrade cache format
        fetch(`${API_BASE_URL}/get_products_by_batch.php?batch_id=${batchId}`)
          .then(res => res.json())
          .then(data => {
            if (data.status === 'success') {
              const upgradeName = data.batch_name || getDisplayName();
              if (upgradeName && upgradeName !== cacheHitName) {
                setCurrentDataName(upgradeName); // Update UI if name found
              }
              // Save in NEW format
              localStorage.setItem(cacheKey, JSON.stringify({
                batch_name: upgradeName,
                items: data.data
              }));
            }
          }).catch(console.error);
        return; // Exit early if cache hit
      } catch (e) {
        localStorage.removeItem(cacheKey);
      }
    }

    try {
      const res = await fetch(`${API_BASE_URL}/get_products_by_batch.php?batch_id=${batchId}`);
      const data = await res.json();
      if (data.status === 'success') {
        processData({ data: { items: data.data } });

        // Prioritize Name from API > Argument > DB Lookup
        const finalName = data.batch_name || getDisplayName();
        setCurrentDataName(finalName); // Update Header Name

        try {
          // Save in NEW format
          localStorage.setItem(cacheKey, JSON.stringify({
            batch_name: finalName,
            items: data.data
          }));
        } catch (storageErr) {
          console.warn("LocalStorage Full:", storageErr);
        }
        showNotification(`✅ Đã tải: ${finalName}`);
      }
    } catch (e) {
      console.error(e);
      showNotification(`❌ Lỗi tải dữ liệu: ${e.message}`, true);
    } finally {
      setLoadingBatch(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('shopee_hunter_user');
    setUser(null);
    showNotification("Đã đăng xuất thành công!");
  };
  // ---------------------

  useEffect(() => {
    if (items.length === 0) return;
    let result = [...items];

    const verifyMin = minPrice !== '' && !isNaN(minPrice);
    const verifyMax = maxPrice !== '' && !isNaN(maxPrice);

    if (verifyMin || verifyMax) {
      const min = verifyMin ? Number(minPrice) : 0;
      const max = verifyMax ? Number(maxPrice) : Infinity;
      result = result.filter(item => {
        const p = getRealPrice(item.finalPrice);
        return p >= min && p <= max;
      });
    } else if (priceFilter !== 'all' && priceFilter !== 'custom') {
      result = result.filter(item => {
        const p = getRealPrice(item.finalPrice);
        if (p <= 0) return false;
        if (priceFilter === '1k') return p <= 1000;
        if (priceFilter === '9k') return p <= 9000;
        if (priceFilter === '29k') return p <= 29000;
        if (priceFilter === '50k') return p <= 50000;
        return true;
      });
    }

    // NEW: Deep Discount Filter
    if (filterDeepDiscount) {
      result = result.filter(item => {
        let discount = 0;
        if (item.raw_discount) {
          discount = parseInt(String(item.raw_discount).replace('%', '')) || 0;
        } else {
          // Recalculate if only raw values
          const finalPrice = item.finalPrice;
          const originalPrice = getRealPrice(item.price_before_discount || 0);
          if (originalPrice > finalPrice && originalPrice > 0) {
            discount = Math.round(((originalPrice - finalPrice) / originalPrice) * 100);
          }
        }
        return discount >= 70;
      });
    }

    // NEW: Search Query Filter
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(item => {
        const name = (item.name || '').toLowerCase();
        return name.includes(query);
      });
    }

    setFilteredItems(result);
    setCurrentPage(1); // Reset pagination on filter change
  }, [priceFilter, items, minPrice, maxPrice, filterDeepDiscount, searchQuery]);

  const handlePresetFilter = (filterId) => {
    setPriceFilter(filterId);
    setMinPrice('');
    setMaxPrice('');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => showNotification("Đã sao chép code!"));
  };

  const generateProductLink = (name, shopid, itemid) => {
    const slug = name ? name.toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/\s+/g, "-") : "san-pham";
    return `https://shopee.co.id/${slug}-i.${shopid}.${itemid}`;
  };

  const getShortName = (fullName, price) => {
    if (!fullName) return "Sản phẩm";
    const words = fullName
      .replace(/[\[\]\(\)\{\}]/g, '')
      .replace(/[^a-zA-ZÀ-ỹ0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 1)
      .slice(0, 3)
      .join(' ');
    const priceStr = formatPrice(price);
    return `${words} ${priceStr}:`;
  };

  // Batch Convert Helper - QUEUE SYSTEM (supports 1000s of links)
  const batchConvertToAffiliate = async (links) => {
    try {
      // 1. Gửi tất cả links vào queue
      const queueResponse = await fetch(`${API_BASE_URL}/force_queue.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ links })
      });
      const queueData = await queueResponse.json();

      if (!queueData.queue_ids || queueData.queue_ids.length === 0) {
        showNotification("❌ Không thể tạo queue!", true);
        return {};
      }

      const queueIds = queueData.queue_ids;
      showNotification(`⏳ Đang xử lý ${queueIds.length} link... (Worker cần đang chạy)`);

      // 2. Poll kết quả
      const resultMap = {};
      const startTime = Date.now();
      const timeout = 300000; // 5 phút cho file lớn

      while (Date.now() - startTime < timeout) {
        await new Promise(r => setTimeout(r, 1000));

        const pollRes = await fetch(`${API_BASE_URL}/worker_api.php?action=check_batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task_ids: queueIds })
        });
        const pollData = await pollRes.json();
        const tasks = pollData.tasks || [];

        let allDone = true;
        let doneCount = 0;

        tasks.forEach(task => {
          if (task.status === 'completed' && task.short_link) {
            resultMap[task.original_link] = task.short_link;
            doneCount++;
          } else if (task.status === 'error') {
            doneCount++;
          } else {
            allDone = false;
          }
        });

        // Update progress
        const percent = Math.round((doneCount / queueIds.length) * 100);
        showNotification(`⚡ Đang xử lý: ${doneCount}/${queueIds.length} (${percent}%)`);

        if (allDone) break;
      }

      const successCount = Object.keys(resultMap).length;
      if (successCount > 0) {
        showNotification(`✅ Đã convert ${successCount}/${links.length} link!`);
      } else {
        showNotification(`⚠️ Worker chưa xử lý. Hãy mở affiliate.shopee.co.id và chạy Worker!`, true);
      }

      return resultMap;
    } catch (error) {
      console.error("Lỗi batch convert:", error);
      showNotification("❌ Lỗi kết nối server!", true);
      return {};
    }
  };

  const convertToAffiliateLink = async (originalLink) => {
    // Legacy wrapper or single use
    const map = await batchConvertToAffiliate([originalLink]);
    return map[originalLink] || originalLink;
  };

  const exportToExcel = async () => {
    if (filteredItems.length === 0) {
      showNotification("❌ Không có sản phẩm để xuất!", true);
      return;
    }
    setIsConverting(true);
    showNotification("⏳ Đang chuyển đổi link Affiliate... Vui lòng chờ!", false);
    const data = [];

    // Chunk items for batch processing
    const chunkSize = 20;
    for (let i = 0; i < filteredItems.length; i += chunkSize) {
      const chunk = filteredItems.slice(i, i + chunkSize);
      const links = chunk.map(item => generateProductLink(item.name, item.shopid, item.itemid));

      // Convert chunk
      const linkMap = await batchConvertToAffiliate(links);

      for (let j = 0; j < chunk.length; j++) {
        const item = chunk[j];
        const realPrice = getRealPrice(item.finalPrice);
        const originalLink = links[j];
        const affLink = linkMap[originalLink] || originalLink;
        const shortName = getShortName(item.name, realPrice);

        data.push({
          'Tên sản phẩm': shortName,
          'Giá': formatPrice(realPrice),
          'Link': affLink
        });
      }
    }
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 40 }, { wch: 15 }, { wch: 10 }, { wch: 60 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Deals');
    const fileName = `shopee_deals_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setIsConverting(false);
    showNotification(`✅ Đã xuất ${filteredItems.length} deal ra Excel (Affiliate)!`);
  };

  const exportToJson = async () => {
    if (filteredItems.length === 0) {
      showNotification("❌ Không có sản phẩm để xuất!", true);
      return;
    }
    setIsConverting(true);
    showNotification("⏳ Đang tạo JSON & lấy link Affiliate...", false);

    try {
      const exportItems = [];
      const chunkSize = 20;

      for (let i = 0; i < filteredItems.length; i += chunkSize) {
        const chunk = filteredItems.slice(i, i + chunkSize);
        const links = chunk.map(item => generateProductLink(item.name, item.shopid, item.itemid));

        const linkMap = await batchConvertToAffiliate(links);

        for (let j = 0; j < chunk.length; j++) {
          const item = chunk[j];
          const originalLink = links[j];
          const affLink = linkMap[originalLink] || originalLink;

          const exportItem = { ...item };
          exportItem.affiliate_link = affLink;
          exportItem.link = affLink;
          exportItems.push(exportItem);
        }
      }

      const jsonString = JSON.stringify({ items: exportItems }, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shopee_hunter_v17_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showNotification(`✅ Đã xuất ${exportItems.length} sản phẩm ra JSON!`);
    } catch (e) {
      console.error(e);
      showNotification("❌ Lỗi xuất JSON", true);
    } finally {
      setIsConverting(false);
    }
  };

  const handleBatchConvert = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsConverting(true);
    let allItemsToConvert = [];

    const readFile = (file) => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const parsed = JSON.parse(event.target.result);
            let items = [];
            if (parsed.items) items = parsed.items;
            else if (parsed.data && parsed.data.items) items = parsed.data.items;
            else if (Array.isArray(parsed)) items = parsed;
            resolve(items);
          } catch (e) {
            console.error(e);
            resolve([]);
          }
        };
        reader.readAsText(file);
      });
    };

    const promises = Array.from(files).map(readFile);
    const results = await Promise.all(promises);
    results.forEach(items => allItemsToConvert.push(...items));

    if (allItemsToConvert.length === 0) {
      showNotification("❌ Không tìm thấy sản phẩm trong các file!", true);
      setIsConverting(false);
      return;
    }

    try {
      showNotification(`⏳ Đang chuẩn bị ${allItemsToConvert.length} link...`);

      // 1. Generate ALL links at once
      const allLinks = allItemsToConvert.map(item => {
        const temp = item.item_basic ? { ...item, ...item.item_basic } : { ...item };
        return generateProductLink(temp.name, temp.shopid, temp.itemid);
      });

      // 2. Send ALL links to queue at once
      const queueRes = await fetch(`${API_BASE_URL}/force_queue.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ links: allLinks })
      });
      const queueData = await queueRes.json();

      if (!queueData.queue_ids || queueData.queue_ids.length === 0) {
        showNotification("❌ Không thể tạo queue!", true);
        setIsConverting(false);
        return;
      }

      const queueIds = queueData.queue_ids;
      showNotification(`🚀 ${queueIds.length} link đã vào queue! Worker đang xử lý...`);

      // 3. Poll for ALL results at once (Workers process in parallel!)
      const resultMap = {};
      const startTime = Date.now();
      const timeout = 600000; // 10 minutes for large files

      while (Date.now() - startTime < timeout) {
        await new Promise(r => setTimeout(r, 2000)); // Poll every 2s to reduce server load

        const pollRes = await fetch(`${API_BASE_URL}/worker_api.php?action=check_batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task_ids: queueIds })
        });
        const pollData = await pollRes.json();
        const tasks = pollData.tasks || [];

        let allDone = true;
        let doneCount = 0;

        tasks.forEach(task => {
          if (task.status === 'completed' && task.short_link) {
            resultMap[task.original_link] = task.short_link;
            doneCount++;
          } else if (task.status === 'error') {
            doneCount++;
          } else {
            allDone = false;
          }
        });

        const percent = Math.round((doneCount / queueIds.length) * 100);
        showNotification(`⚡ ${doneCount}/${queueIds.length} (${percent}%) - ${Object.keys(resultMap).length} OK`);

        if (allDone) break;
      }

      // 4. Build converted items
      const convertedItems = allItemsToConvert.map((item, idx) => {
        const exportItem = item.item_basic ? { ...item, ...item.item_basic } : { ...item };
        const originalLink = allLinks[idx];
        const affLink = resultMap[originalLink] || originalLink;
        exportItem.affiliate_link = affLink;
        exportItem.link = affLink;
        return exportItem;
      });

      // 5. Download result
      const jsonString = JSON.stringify({ items: convertedItems }, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `converted_affiliate_${new Date().getTime()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const successCount = Object.keys(resultMap).length;
      showNotification(`✅ Hoàn thành! ${successCount}/${allLinks.length} link đã convert.`);
    } catch (err) {
      console.error(err);
      showNotification("❌ Lỗi xử lý convert.", true);
    } finally {
      setIsConverting(false);
      e.target.value = null;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-cream)] font-sans text-[var(--color-text-dark)] flex flex-col font-kawaii">
      <header className="relative z-50">
        {/* Main Kawaii Gradient Bar */}
        <div className="header-kawaii-main text-white shadow-md relative z-20 pb-4 pt-3 px-3 md:px-4">
          <div className="flex justify-between items-center max-w-7xl mx-auto">
            {/* Left: Logo */}
            <div className="flex items-center gap-2 md:gap-4">
              <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setViewMode('input')}>
                <div className="bg-white/20 p-1.5 md:p-2 rounded-full backdrop-blur-sm flex-shrink-0">
                  <Flame className="w-5 h-5 md:w-6 md:h-6 text-white" fill="currentColor" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg md:text-2xl font-black tracking-wide drop-shadow-sm font-kawaii whitespace-nowrap">Flash Sale Shopee</h1>
                  <p className="text-[8px] md:text-[10px] text-white/90 font-bold tracking-widest uppercase opacity-80 truncate">Group Săn Sale Cùng Jen Jen</p>
                </div>
              </div>
            </div>

            {/* Center: Search (Visible on Desktop - Admin Only) */}
            {user?.rank === 'Admin' && (
              <div className="hidden md:block flex-1 max-w-md mx-4">
                <div className="relative group w-full">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[var(--color-coral)]" />
                  <input
                    type="text"
                    placeholder="Tìm đợt khác..."
                    onFocus={() => setViewMode('input')}
                    className="w-full bg-white text-[var(--color-text-dark)] text-sm font-bold pl-12 pr-6 py-3 rounded-full focus:outline-none focus:ring-4 focus:ring-white/30 shadow-inner transition placeholder-gray-400 kawaii-shadow"
                  />
                </div>
              </div>
            )}

            {/* Right: User */}
            <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
              {loadingBatch && <div className="hidden md:flex items-center gap-2 text-xs text-white font-bold animate-pulse"><Loader className="w-4 h-4 animate-spin" /> Loading...</div>}

              {/* Admin Button - Shows when logged in as Admin */}
              {user?.rank === 'Admin' && (
                <button
                  onClick={() => setShowAdmin(true)}
                  className="bg-gradient-to-r from-[#FF8F00] to-[#FF6F00] text-white px-2 md:px-4 py-2 rounded-full text-xs font-bold shadow-md hover:scale-105 transition kawaii-btn flex items-center gap-1"
                  title="Admin Dashboard"
                >
                  <Crown className="w-4 h-4" />
                  <span className="hidden md:inline">Admin</span>
                </button>
              )}

              {!user ? (
                <button onClick={() => setShowLogin(true)} className="bg-white text-[var(--color-fire)] px-4 md:px-6 py-2 rounded-full text-xs md:text-sm font-bold shadow-md hover:scale-105 transition kawaii-btn whitespace-nowrap">
                  Đăng nhập
                </button>
              ) : (
                <button onClick={handleLogout} className="bg-white/20 hover:bg-white/30 text-white border-2 border-white/40 px-3 md:px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-1 kawaii-btn whitespace-nowrap">
                  Thoát
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 relative">

        <main className="flex-1 w-full relative bg-gradient-to-b from-[#FFF5F5] to-white p-3 md:p-6 min-h-screen">
          {notification && (
            <div className={`fixed top-20 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-4 px-5 py-3 rounded-2xl shadow-xl z-[100] flex items-center ${notification.isError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'}`}>
              {notification.isError ? <X className="w-5 h-5 mr-2" /> : <Check className="w-5 h-5 mr-2" />}
              <span className="font-medium text-sm">{notification.msg}</span>
            </div>
          )}

          {/* TAB NAVIGATION - Always at top */}
          <div className="max-w-7xl mx-auto mb-4">
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setMainTab('flash')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${mainTab === 'flash'
                  ? 'bg-[#EE4D2D] text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-200'
                  }`}
              >
                <Flame className="w-4 h-4" fill={mainTab === 'flash' ? 'currentColor' : 'none'} />
                Flash Sale
              </button>

              <button
                onClick={() => setMainTab('voucher')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${mainTab === 'voucher'
                  ? 'bg-[#667eea] text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-purple-50 border border-purple-200'
                  }`}
              >
                <Ticket className="w-4 h-4" />
                Tìm Mã Giảm Giá
              </button>
            </div>
          </div>

          {/* Batch Selector - Only when Flash Sale tab */}
          {mainTab === 'flash' && dbBatches.length > 0 && (
            <div className="max-w-7xl mx-auto mb-4 md:mb-6">
              <div className="bg-gradient-to-r from-[#FFF0F5] to-[#FFF5EE] rounded-2xl p-3 md:p-4 shadow-sm border border-pink-100">
                <div className="flex flex-col gap-3">
                  {/* Timer - Full width on mobile */}
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-sm font-semibold text-[#EE4D2D] flex items-center gap-1">
                      <Flame className="w-4 h-4" fill="currentColor" /> Flash Sale
                    </span>
                    <div className="bg-gradient-to-r from-[#EE4D2D] to-[#FF6B35] text-white px-4 py-1.5 rounded-full font-mono font-bold text-sm md:text-base flex items-center gap-2 shadow-md">
                      <Clock className="w-4 h-4" />
                      <TimeDisplay />
                    </div>
                  </div>

                  {/* Batch Pills - Scrollable on mobile */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    {[...dbBatches].sort((a, b) => a.id - b.id).map(b => (
                      <button
                        key={b.id}
                        onClick={() => {
                          loadFromDatabase(b.id, b.batch_name);
                          setActiveBatchId(b.id);
                        }}
                        className={`px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 flex-shrink-0
                          ${activeBatchId === b.id
                            ? 'bg-[#EE4D2D] text-white shadow-md'
                            : 'bg-white text-gray-600 hover:bg-pink-50 border border-pink-200'
                          }`}
                      >
                        {b.batch_name}
                        <span className={`text-[10px] md:text-xs px-1.5 py-0.5 rounded-full ${activeBatchId === b.id ? 'bg-white/20' : 'bg-pink-50 text-pink-600'}`}>
                          {b.item_count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedItem && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#3E2723]/80 backdrop-blur-sm" onClick={() => setSelectedItem(null)}>
              <div className="bg-white rounded-[30px] border-4 border-[#FFE0B2] shadow-2xl w-full max-w-3xl h-[80vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-[#FFE0B2] flex justify-between items-center bg-gradient-to-r from-[#FFCCBC] to-[#FFE0B2]">
                  <h3 className="font-black text-lg text-[#E65100] flex items-center">
                    <Code className="w-5 h-5 mr-2" /> Raw Data Inspector
                  </h3>
                  <button onClick={() => setSelectedItem(null)} className="p-2 hover:bg-white/50 rounded-full transition">
                    <X className="w-5 h-5 text-[#E65100]" />
                  </button>
                </div>
                <div className="flex-1 overflow-auto p-4 font-mono text-xs text-[#3E2723] bg-[#FFF8E1]">
                  <pre>{JSON.stringify(selectedItem, null, 2)}</pre>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'input' && (
            <div className="max-w-5xl mx-auto animate-fade-in-up">

              <div className="flex flex-wrap justify-between items-start md:items-center gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl md:text-2xl font-black text-[#3E2723]">Flash Sale Vuvumiu</h2>
                  {user ? (
                    <div className="flex flex-wrap items-center gap-2 md:gap-4">
                      <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border-2 ${user.rank === 'VIP' ? 'bg-[#FFF9C4] text-[#F57F17] border-[#FBC02D]' : 'bg-[#F1F8E9] text-[#558B2F] border-[#AED581]'}`}>
                        <Crown className="w-3 h-3" />
                        {user.rank} Member
                      </div>
                      <div className="text-[#5D4037] text-sm flex items-center gap-2 font-bold">
                        <User className="w-4 h-4" /> Hi, <span className="text-[#E65100]">{user.username}</span>
                        {user.rank === 'Admin' && (
                          <button onClick={() => setShowAdmin(true)} className="text-xs bg-[#FF5722] text-white px-3 py-1 rounded-full hover:bg-[#E64A19] border-b-2 border-[#BF360C] ml-1 transition">
                            Admin CP
                          </button>
                        )}
                        <button onClick={handleLogout} className="ml-2 text-xs text-[#D32F2F] hover:text-[#B71C1C] font-bold underline">Thoát</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowLogin(true)} className="flex items-center gap-1 bg-[#FF5722] hover:bg-[#E64A19] text-white px-4 py-2 rounded-full text-xs font-bold transition-all shadow-lg border-b-4 border-[#BF360C] active:border-b-0 active:translate-y-1">
                      <User className="w-3 h-3" /> Đăng nhập
                    </button>
                  )}
                </div>

                {/* Guide toggle - Admin only */}
                {user?.rank === 'Admin' && (
                  <div className="flex items-center">
                    <button onClick={() => setShowGuide(!showGuide)} className="text-[#FF5722] text-sm font-bold hover:underline flex items-center bg-[#FFF3E0] px-3 py-2 rounded-full border border-[#FFCC80]">
                      {showGuide ? 'Ẩn hướng dẫn' : 'Hiện hướng dẫn'} {showGuide ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
                    </button>
                  </div>
                )}
              </div>

              {/* ADMIN ONLY: GUIDE & UPLOAD */}
              {user?.rank === 'Admin' ? (
                <>
                  {showGuide && (
                    <div className="bg-white rounded-[30px] shadow-lg overflow-hidden mb-8 border-4 border-[#FFE0B2]">
                      <div className="bg-gradient-to-r from-[#FFCCBC] to-[#FFE0B2] p-4 border-b border-[#FFCC80] flex items-center justify-between">
                        <div className="flex items-center text-[#E65100]">
                          <Terminal className="w-6 h-6 mr-2" />
                          <h2 className="text-lg font-black">BƯỚC 1: FLASH SALE VUVUMIU</h2>
                        </div>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 bg-[#FFF8E1]">
                        <div>
                          <ol className="list-decimal list-inside space-y-4 text-[#3E2723] text-sm font-bold">
                            <li>Vào Shopee Flash Sale trên máy tính.</li>
                            <li>Nhấn <kbd className="bg-[#FFE0B2] px-2 py-1 rounded border border-[#FFCC80]">F12</kbd> → <b>Console</b> → Nhấn <Trash2 className="inline w-3 h-3" /> xóa lỗi.</li>
                            <li>Copy code v17 bên phải, dán vào và <b>Enter</b>.</li>
                            <li>
                              <span className="text-[#FF5722] font-black block mt-2">✨ VACUUM SCROLL:</span>
                              Nhấn nút <b className="bg-[#FF5722] text-white px-2 py-1 rounded text-xs">🌪️ HÚT TỪ TỪ</b> trên web.
                              Tool sẽ cuộn chậm rãi để không bỏ sót gói tin nào.
                            </li>
                            <li>Nếu thấy đủ dữ liệu, bấm nút ĐỎ <b className="text-[#D32F2F]">"⛔ DỪNG"</b> rồi tải file về.</li>
                          </ol>
                        </div>
                        <div className="relative group flex flex-col h-full">
                          <textarea readOnly className="flex-1 w-full min-h-[150px] bg-[#FFF3E0] text-[#E65100] p-4 rounded-2xl text-xs font-mono border-2 border-[#FFCC80] focus:outline-none resize-none shadow-inner" value={interceptorScript} />
                          <button onClick={() => copyToClipboard(interceptorScript)} className="absolute bottom-4 right-4 bg-[#FF5722] hover:bg-[#E64A19] text-white px-4 py-2 rounded-full shadow-lg text-xs font-extrabold transition flex items-center border-b-4 border-[#BF360C] hover:scale-105 active:border-b-0 active:translate-y-1">
                            <Copy className="w-4 h-4 mr-2" /> COPY CODE
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BƯỚC 1.5: Script v3.7 PRO với Slider tốc độ */}
                  {showGuide && (
                    <div className="bg-white rounded-[30px] shadow-lg overflow-hidden mb-8 border-4 border-[#B2EBF2]">
                      <div className="bg-gradient-to-r from-[#4DD0E1] to-[#26C6DA] p-4 border-b border-[#00BCD4] flex items-center justify-between">
                        <div className="flex items-center text-[#006064]">
                          <Zap className="w-6 h-6 mr-2" />
                          <h2 className="text-lg font-black">BƯỚC 1.5: HUNTER v3.7 PRO (Điều chỉnh tốc độ)</h2>
                        </div>
                        <span className="bg-[#E74C3C] text-white text-xs font-bold px-3 py-1 rounded-full">PRO CONTROL</span>
                      </div>
                      <div className="p-6 bg-[#E0F7FA]">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <p className="text-sm font-bold text-[#006064]">🔥 Tính năng nâng cao:</p>
                            <ul className="text-sm text-[#00838F] space-y-2 font-medium">
                              <li>⚡ <b>Slider điều chỉnh tốc độ</b> cuộn (100ms - 1000ms)</li>
                              <li>▶️ Nút <b>CHẠY MỚI / TẠM DỪNG / TIẾP TỤC</b></li>
                              <li>💾 <b>Tự động lưu</b> dữ liệu vào localStorage</li>
                              <li>🚫 <b>Lọc bỏ</b> Shop Mall / Shop Official</li>
                            </ul>
                          </div>
                          <div className="relative group flex flex-col h-full">
                            <textarea readOnly className="flex-1 w-full min-h-[150px] bg-white text-[#00838F] p-4 rounded-2xl text-xs font-mono border-2 border-[#80DEEA] focus:outline-none resize-none shadow-inner" value={advancedScript} />
                            <button onClick={() => copyToClipboard(advancedScript)} className="absolute bottom-4 right-4 bg-[#00BCD4] hover:bg-[#00ACC1] text-white px-4 py-2 rounded-full shadow-lg text-xs font-extrabold transition flex items-center border-b-4 border-[#0097A7] hover:scale-105 active:border-b-0 active:translate-y-1">
                              <Copy className="w-4 h-4 mr-2" /> COPY v3.7
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="max-w-xl mx-auto mt-10 p-8 bg-white/80 rounded-[40px] shadow-xl border-4 border-[#FFE0B2] backdrop-blur-sm relative">
                    {/* Decor */}
                    <Leaf className="absolute -top-4 -left-4 w-12 h-12 text-[#AED581] rotate-[-20deg]" fill="currentColor" />
                    <Flame className="absolute -bottom-4 -right-4 w-16 h-16 text-[#FFCCBC] rotate-[10deg]" fill="currentColor" />

                    <div className="text-center mb-8">
                      <div className="bg-[#FFF3E0] p-4 rounded-full mb-3 border-2 border-[#FFCC80] w-20 h-20 mx-auto flex items-center justify-center shadow-inner"><Upload className="w-10 h-10 text-[#EF6C00]" /></div>
                      <h2 className="text-2xl font-black text-[#E65100] text-center mb-2">Bước 2: Thả file JSON vào đây</h2>
                      <p className="text-[#3E2723]/70 text-sm font-bold text-center">Tool sẽ phân tích file bạn vừa "hút" được</p>
                    </div>
                    <div
                      className={`border-4 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer group relative overflow-hidden bg-[#FFF8E1] ${dragActive ? 'border-[#FF5722] bg-[#FFCCBC]/20 scale-105' : 'border-[#FFCC80] hover:border-[#FFAB91] hover:bg-white'}`}
                      onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
                      onClick={() => document.getElementById('file-upload').click()}
                    >
                      <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm group-hover:scale-110 transition-transform z-10 relative border-4 border-[#FFE0B2]">
                        <FileJson className={`w-10 h-10 transition ${dragActive ? 'text-[#FF5722]' : 'text-[#FF9800] group-hover:text-[#FF5722]'}`} />
                      </div>
                      <p className="text-[#3E2723] font-bold text-lg mb-2 relative z-10">Kéo thả file <code>shopee_v17_vacuum.json</code></p>
                      <input type="file" accept=".json" multiple onChange={handleFileUpload} className="hidden" id="file-upload" />
                    </div>
                    <div className="mt-8 text-center">
                      <button onClick={loadDemoData} className="bg-[#DCEDC8] hover:bg-[#C5E1A5] text-[#33691E] border-b-4 border-[#AED581] active:border-b-0 active:translate-y-1 py-3 px-6 rounded-xl text-sm font-bold transition flex items-center justify-center w-full shadow-sm mx-auto kawaii-btn"><Eye className="w-4 h-4 mr-2" /> Dùng thử dữ liệu mẫu</button>
                    </div>
                  </div>
                </>
              ) : (
                /* GUEST / MEMBER PLACEHOLDER */
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white/60 rounded-[40px] border-4 border-[#FFE0B2] backdrop-blur-sm mx-4">
                  <div className="bg-[#FFEBEE] p-8 rounded-full mb-6 animate-pulse shadow-sm border-4 border-[#FFCDD2]">
                    <Clock className="w-20 h-20 text-[#EF5350]" />
                  </div>
                  <h2 className="text-3xl font-black text-[#3E2723] mb-4 tracking-tight drop-shadow-sm">Chưa có Flash Sale nào đang hoạt động</h2>
                  <p className="text-[#5D4037] max-w-lg mx-auto leading-relaxed font-bold bg-[#FFF3E0] p-4 rounded-xl border border-[#FFE0B2]">
                    Hệ thống chưa ghi nhận gói dữ liệu nào được kích hoạt. <br />
                    Vui lòng quay lại sau ít phút hoặc check thông báo từ Admin Jen Yao nhé! ⚡
                  </p>
                </div>
              )}
            </div>
          )}

          {viewMode === 'dashboard' && (
            <div className="max-w-7xl mx-auto">

              {/* TAB CONTENT: FLASH SALE */}
              {mainTab === 'flash' && (
                <>
                  {/* Filter Bar - Soft styling */}
                  <div className="bg-gradient-to-r from-[#FFF0F5] to-[#FFF5EE] p-3 md:p-4 rounded-2xl mb-4 md:mb-6 shadow-sm border border-pink-100">
                    {/* Filter Buttons - Scrollable on mobile */}
                    <div className="flex gap-2 overflow-x-auto pb-3 items-center -mx-1 px-1">
                      <span className="text-xs md:text-sm font-semibold text-[#EE4D2D] mr-1 whitespace-nowrap">❤️ Lọc:</span>
                      {[
                        { id: 'all', label: 'Tất cả' },
                        { id: '1k', label: '< 1K' },
                        { id: '9k', label: '< 9K' },
                        { id: '29k', label: '< 29K' },
                        { id: '50k', label: '< 50K' },
                      ].map(filter => (
                        <button
                          key={filter.id}
                          onClick={() => handlePresetFilter(filter.id)}
                          className={`whitespace-nowrap px-3 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-medium transition-all flex-shrink-0
                          ${priceFilter === filter.id
                              ? 'bg-[#EE4D2D] text-white shadow-md'
                              : 'bg-white text-gray-600 border border-pink-200 hover:bg-pink-50'}`}
                        >
                          {filter.label}
                        </button>
                      ))}

                      <button
                        onClick={() => setFilterDeepDiscount(!filterDeepDiscount)}
                        className={`whitespace-nowrap px-3 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-medium transition-all flex items-center gap-1 flex-shrink-0
                      ${filterDeepDiscount
                            ? 'bg-green-500 text-white shadow-md'
                            : 'bg-white text-gray-600 border border-pink-200 hover:bg-pink-50'}`}
                      >
                        <Zap className={`w-3 h-3 md:w-4 md:h-4 ${filterDeepDiscount ? 'fill-current' : ''}`} />
                        -70%
                      </button>
                    </div>

                    {/* Search Bar */}
                    <div className="relative">
                      <div className="flex items-center gap-2 bg-white rounded-full border border-pink-200 overflow-hidden focus-within:border-[#EE4D2D] focus-within:shadow-md transition-all">
                        <Search className="w-4 h-4 md:w-5 md:h-5 text-pink-400 ml-3 md:ml-4" />
                        <input
                          type="text"
                          placeholder="Tìm sản phẩm..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="flex-1 bg-transparent px-1 md:px-2 py-2 md:py-3 text-sm md:text-base text-[#4A4A4A] focus:outline-none placeholder-[#DDA0DD] min-w-0"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery('')}
                            className="p-1.5 md:p-2 mr-1 md:mr-2 text-[#FF69B4] hover:bg-[#FFE4EC] rounded-full transition"
                            title="Xóa tìm kiếm"
                          >
                            <X className="w-3.5 h-3.5 md:w-4 md:h-4" />
                          </button>
                        )}
                      </div>
                      {searchQuery && (
                        <div className="absolute right-2 md:right-4 top-full mt-0.5 md:mt-1 text-[10px] md:text-xs text-[#FF1493] font-bold">
                          💖 {filteredItems.length} sản phẩm
                        </div>
                      )}
                    </div>

                    {/* Custom Price Input + Action Buttons - Kawaii Pink */}
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center justify-between pt-2 sm:pt-3 border-t border-[#FFD4E5]">
                      {/* Custom Price Input - Kawaii Pink */}
                      <div className="flex items-center gap-1 sm:gap-2 bg-white p-1 sm:p-2 px-2 sm:px-3 rounded-xl sm:rounded-2xl border-2 border-[#FFD4E5] shadow-md w-full sm:w-auto justify-center sm:justify-start">
                        <span className="text-[10px] sm:text-xs font-bold text-[#FF69B4] whitespace-nowrap">💰</span>
                        <input
                          type="number"
                          placeholder="Min"
                          value={minPrice}
                          onChange={(e) => {
                            setMinPrice(e.target.value);
                            setPriceFilter('custom');
                          }}
                          className="w-16 sm:w-20 bg-white border-2 border-[#FFD4E5] rounded-full px-2 py-1 sm:py-2 text-xs sm:text-sm text-gray-700 focus:outline-none focus:border-[#FF69B4] text-center"
                        />
                        <span className="text-[#FF69B4] font-bold text-xs">~</span>
                        <input
                          type="number"
                          placeholder="Max"
                          value={maxPrice}
                          onChange={(e) => {
                            setMaxPrice(e.target.value);
                            setPriceFilter('custom');
                          }}
                          className="w-16 sm:w-20 bg-white border-2 border-[#FFD4E5] rounded-full px-2 py-1 sm:py-2 text-xs sm:text-sm text-gray-700 focus:outline-none focus:border-[#FF69B4] text-center"
                        />
                      </div>

                      {/* Action Buttons - Grid on mobile, flex on tablet/desktop */}
                      <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center justify-center sm:justify-start gap-1 sm:gap-2 w-full sm:w-auto">
                        {/* SAVE BUTTON */}
                        {items.length > 0 && user?.rank === 'Admin' && (
                          <button
                            onClick={saveToDatabase}
                            disabled={loading}
                            className="text-xs sm:text-sm font-bold p-2 sm:px-4 sm:py-3 rounded-full border-b-3 bg-gradient-to-r from-[#98FF98] to-[#7CFC00] text-[#228B22] border-[#32CD32] hover:scale-105 transition-all flex items-center justify-center gap-1 shadow-md"
                            title="Lưu vào Database"
                          >
                            <Save className="w-4 h-4 sm:hidden" />
                            <span className="hidden sm:inline">💾 Lưu</span>
                          </button>
                        )}

                        {/* ADMIN ONLY: BATCH CONVERT BUTTON */}
                        {user?.rank === 'Admin' && (
                          <div className="relative">
                            <button
                              onClick={() => document.getElementById('batch-convert-input').click()}
                              disabled={isConverting}
                              className={`text-xs sm:text-sm font-bold p-2 sm:px-4 sm:py-3 rounded-full border-b-3 flex items-center justify-center gap-1 transition-all hover:scale-105 shadow-md ${isConverting
                                ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-[#FFB6C1] to-[#FF69B4] border-[#FF1493] text-white'
                                }`}
                              title="Upload JSON -> Convert Link"
                            >
                              <Upload className="w-4 h-4 sm:hidden" />
                              <span className="hidden sm:inline">⚡ Convert</span>
                            </button>
                            <input type="file" id="batch-convert-input" className="hidden" accept=".json" multiple onChange={handleBatchConvert} />
                          </div>
                        )}

                        {/* ADMIN ONLY: BUTTONS GROUP */}
                        {user?.rank === 'Admin' && (
                          <>
                            <button
                              onClick={exportToJson}
                              disabled={isConverting}
                              className="text-xs sm:text-sm font-bold p-2 sm:px-4 sm:py-3 rounded-full border-b-3 bg-gradient-to-r from-[#DDA0DD] to-[#BA55D3] text-white border-[#9932CC] hover:scale-105 transition-all flex items-center justify-center gap-1 shadow-md"
                            >
                              <FileJson className="w-4 h-4 sm:hidden" />
                              <span className="hidden sm:inline">📋 JSON</span>
                            </button>

                            <button
                              onClick={exportToExcel}
                              disabled={isConverting}
                              className={`text-xs sm:text-sm font-bold p-2 sm:px-4 sm:py-3 rounded-full border-b-3 flex items-center justify-center gap-1 transition-all hover:scale-105 shadow-md ${isConverting
                                ? 'bg-gray-100 border-gray-200 text-gray-400'
                                : 'bg-gradient-to-r from-[#87CEEB] to-[#6495ED] border-[#4169E1] text-white'
                                }`}
                            >
                              {isConverting ? <Loader className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 sm:hidden" />}
                              <span className="hidden sm:inline">📊 Excel</span>
                            </button>
                          </>
                        )}

                        {/* Stats - Kawaii Pink - Compact on mobile */}
                        <div className="text-[10px] sm:text-sm font-bold text-white bg-gradient-to-r from-[#FF69B4] to-[#FF1493] px-2 sm:px-4 py-1.5 sm:py-3 rounded-full border-b-2 sm:border-b-3 border-[#C71585] flex items-center shadow-md whitespace-nowrap flex-shrink-0">
                          <span className="hidden sm:inline">💖 </span>
                          <span className="font-black">{filteredItems.length}</span>
                          <span className="mx-0.5 opacity-70">/</span>
                          <span>{items.length}</span>
                          <span className="hidden sm:inline ml-1">deal</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {filteredItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 bg-white/80 rounded-[40px] border-4 border-[#FFE0B2] shadow-sm">
                      <ShoppingBag className="w-20 h-20 text-[#FFCC80] mb-4" />
                      <h3 className="text-xl font-black text-[#E65100]">Không tìm thấy deal nào</h3>
                      <p className="text-[#3E2723]/60 font-bold mt-2">Thử chọn bộ lọc khác xem sao bé ơi! 🔍</p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                        {filteredItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((item, index) => {
                          const finalPrice = item.finalPrice;
                          // Improved Logic: Parse raw discount or calculate
                          let discount = 0;
                          if (item.raw_discount) {
                            discount = parseInt(String(item.raw_discount).replace('%', '')) || 0;
                          }

                          let originalPrice = getRealPrice(item.price_before_discount || 0);

                          // Fallback: If original price missing but we have discount, back-calculate
                          if (originalPrice <= finalPrice && discount > 0) {
                            originalPrice = Math.round(finalPrice / (1 - discount / 100));
                          }

                          // Recalculate discount if we have both prices but no raw discount
                          if (discount === 0 && originalPrice > finalPrice) {
                            discount = Math.round(((originalPrice - finalPrice) / originalPrice) * 100);
                          }

                          const link = item.affiliate_link || item.link || generateProductLink(item.name, item.shopid, item.itemid);
                          let imgPath = item.image;
                          const imageUrl = imgPath && imgPath.startsWith('http') ? imgPath : `https://down-vn.img.susercontent.com/file/${imgPath}`;
                          const isCalculated = item.priceMethod === 'calculated';

                          return (
                            <div key={index} className="card-kawaii group flex flex-col h-full relative">

                              {/* Card Status Header - Kawaii gradient - Compact on mobile */}
                              <div className={`h-5 sm:h-6 flex items-center justify-between px-1.5 sm:px-3 text-[7px] sm:text-[10px] font-black text-white uppercase tracking-tight sm:tracking-wider
                                ${isCalculated
                                  ? 'bg-gradient-to-r from-[#FFB6C1] to-[#FF8E8E]'
                                  : 'bg-gradient-to-r from-[#A5D6A7] to-[#81C784]'}`}>
                                <div className="flex items-center gap-0.5 whitespace-nowrap">
                                  {isCalculated ? <Calculator className="w-2 h-2 sm:w-3 sm:h-3" /> : <Zap className="w-2 h-2 sm:w-3 sm:h-3" />}
                                  {isCalculated ? '💗 GIÁ TÍNH TOÁN' : '🔥 HOT SALE'}
                                </div>
                                <span className="text-white font-black">-{discount}%</span>
                              </div>

                              <div className="relative aspect-square bg-gradient-to-br from-pink-50 to-white overflow-hidden cursor-pointer" onClick={() => window.open(link, '_blank')}>
                                <img
                                  src={imageUrl}
                                  alt={item.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                  onError={(e) => e.target.src = 'https://placehold.co/400x400?text=No+Img'}
                                />

                                {getRealPrice(finalPrice) <= 1000 && (
                                  <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-[#FF1493] to-[#FF69B4] text-white text-[10px] font-black px-4 py-1.5 rounded-full shadow-lg border-2 border-white whitespace-nowrap z-10 flex items-center gap-1 pulse-pink">
                                    ✨ SĂN 1K NGAY 💖
                                  </div>
                                )}
                              </div>

                              <div className="p-3 pt-2 flex-1 flex flex-col bg-white relative">
                                <h3
                                  onClick={() => window.open(link, '_blank')}
                                  className="text-xs font-bold text-[#3E2723] leading-tight mb-2 line-clamp-2 min-h-[2.4em] hover:text-[#FF5722] cursor-pointer transition-colors"
                                  title={item.name}
                                >
                                  {item.name}
                                </h3>

                                <div className="mt-auto">
                                  {/* Discount Badge + Original Price */}
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-black text-white bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] px-2 py-0.5 rounded-full shadow-sm">
                                      -{discount}%
                                    </span>
                                    {originalPrice > finalPrice && (
                                      <span className="text-[10px] text-gray-400 line-through">
                                        {formatPrice(originalPrice)}
                                      </span>
                                    )}
                                  </div>

                                  {/* Final Price - Kawaii pink */}
                                  <div className="flex items-center gap-1 mb-3">
                                    <span className="text-xl font-black price-kawaii">
                                      {formatPrice(finalPrice)}
                                    </span>
                                    <span className="text-pink-400">💕</span>
                                  </div>

                                  {/* Action Buttons - Kawaii style */}
                                  <div className="grid grid-cols-5 gap-2">
                                    <a
                                      href={link}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`col-span-4 text-xs font-bold py-2 rounded-2xl flex justify-center items-center transition-all border-b-4 active:border-b-0 active:translate-y-1 hover:scale-[1.02]
                                    ${isCalculated
                                          ? 'bg-gradient-to-r from-[#FFB6C1] to-[#FF8E8E] text-white border-[#E75480]'
                                          : 'bg-gradient-to-r from-[#81C784] to-[#66BB6A] text-white border-[#4CAF50]'} shadow-md`}
                                    >
                                      Mua Ngay ✨
                                    </a>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        navigator.clipboard.writeText(link);
                                        showNotification("✅ Đã sao chép link!");
                                      }}
                                      className="col-span-1 bg-gradient-to-r from-[#FFE4E1] to-[#FFD4E5] text-[#E75480] border-b-4 border-[#FFB6C1] hover:from-[#FFD4E5] hover:to-[#FFC0CB] active:border-b-0 active:translate-y-1 rounded-2xl flex justify-center items-center transition-all hover:scale-105"
                                      title="Sao chép"
                                    >
                                      <Copy className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>


                      {/* Pagination Controls - Mobile Optimized */}
                      <div className="flex justify-center items-center gap-2 sm:gap-4 mt-8 pb-8 px-4">
                        <button
                          onClick={() => {
                            setCurrentPage(prev => Math.max(prev - 1, 1));
                            document.querySelector('main').scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          disabled={currentPage === 1}
                          className={`px-3 sm:px-4 py-2 rounded-xl border-b-4 active:border-b-0 active:translate-y-1 text-xs sm:text-sm font-bold flex items-center gap-1 transition-all kawaii-btn whitespace-nowrap ${currentPage === 1 ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50' : 'border-[#FFCC80] text-[#E65100] bg-[#FFF3E0] hover:bg-[#FFE0B2]'}`}
                        >
                          <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Trước</span>
                        </button>

                        <span className="text-[#3E2723] text-xs sm:text-sm font-bold bg-white px-3 sm:px-5 py-2 rounded-2xl border-2 border-[#FFE0B2] shadow-sm flex items-center gap-1 whitespace-nowrap">
                          <LayoutList className="w-4 h-4 text-[#FF9800] hidden sm:block" />
                          <span className="sm:hidden">📄</span>
                          <span className="text-[#E65100] font-bold">{currentPage}</span>
                          <span className="text-gray-400">/</span>
                          <span>{Math.ceil(filteredItems.length / ITEMS_PER_PAGE) || 1}</span>
                        </span>

                        <button
                          onClick={() => {
                            setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE)));
                            document.querySelector('main').scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          disabled={currentPage >= Math.ceil(filteredItems.length / ITEMS_PER_PAGE)}
                          className={`px-3 sm:px-4 py-2 rounded-xl border-b-4 active:border-b-0 active:translate-y-1 text-xs sm:text-sm font-bold flex items-center gap-1 transition-all kawaii-btn whitespace-nowrap ${currentPage >= Math.ceil(filteredItems.length / ITEMS_PER_PAGE) ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50' : 'border-[#FFCC80] text-[#E65100] bg-[#FFF3E0] hover:bg-[#FFE0B2]'}`}
                        >
                          <span className="hidden sm:inline">Sau</span> <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}

              {/* TAB CONTENT: VOUCHER FINDER */}
              {mainTab === 'voucher' && (
                <div className="bg-gradient-to-br from-[#E8EAF6] to-[#F3E5F5] p-3 md:p-6 rounded-2xl shadow-lg border border-[#C5CAE9]">
                  <div className="text-center mb-4">
                    <h2 className="text-lg md:text-2xl font-bold text-[#667eea] flex items-center justify-center gap-2">
                      <Ticket className="w-5 h-5 md:w-6 md:h-6" />
                      Tìm Mã Giảm Giá
                    </h2>
                    <p className="text-xs md:text-sm text-gray-500 mt-1">
                      Nhập link sản phẩm để tìm voucher 🎫
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 md:p-4 shadow-sm border border-[#E0E7FF]">
                    <ShopeeVoucherTool user={user} />
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Footer - Dark Elegant Style */}
      <footer className="bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f0f23] text-white py-12 px-4 relative">
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>

        <div className="max-w-6xl mx-auto relative z-10">
          {/* Main Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#FF6B6B] to-[#FF8E53] rounded-2xl flex items-center justify-center text-2xl shadow-lg shadow-[#FF6B6B]/20">
                  🔥
                </div>
                <div>
                  <h4 className="text-xl font-black">Vuvumiu</h4>
                  <p className="text-xs text-gray-400">Flash Sale Hunter</p>
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed mb-4">
                Nền tảng săn deal Shopee thông minh, cập nhật nhanh nhất!
              </p>
              {/* Social Icons */}
              <div className="flex gap-3">
                <a href="https://t.me/vuvumiu" target="_blank" rel="noopener noreferrer" className="w-9 h-9 bg-white/10 hover:bg-[#0088cc] rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:shadow-lg">📱</a>
                <a href="https://zalo.me/g/vpjqyo440" target="_blank" rel="noopener noreferrer" className="w-9 h-9 bg-white/10 hover:bg-[#0068ff] rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:shadow-lg">💬</a>
                <a href="https://bom.so/vuvumiu" target="_blank" rel="noopener noreferrer" className="w-9 h-9 bg-white/10 hover:bg-[#1877f2] rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:shadow-lg">👥</a>
              </div>
            </div>

            {/* Links */}
            <div>
              <h5 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Liên Kết</h5>
              <ul className="space-y-3">
                <li><a href="/gioi-thieu" className="text-gray-400 hover:text-white transition text-sm flex items-center gap-2 group"><span className="w-1 h-1 bg-gray-600 group-hover:bg-[#FF6B6B] rounded-full transition"></span>Về chúng tôi</a></li>
                <li><a href="/lien-he" className="text-gray-400 hover:text-white transition text-sm flex items-center gap-2 group"><span className="w-1 h-1 bg-gray-600 group-hover:bg-[#FF6B6B] rounded-full transition"></span>Liên hệ</a></li>
                <li><a href="https://shopee.co.id" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition text-sm flex items-center gap-2 group"><span className="w-1 h-1 bg-gray-600 group-hover:bg-[#FF6B6B] rounded-full transition"></span>Shopee Vietnam</a></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h5 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Pháp Lý</h5>
              <ul className="space-y-3">
                <li><a href="/chinh-sach-bao-mat" className="text-gray-400 hover:text-white transition text-sm flex items-center gap-2 group"><span className="w-1 h-1 bg-gray-600 group-hover:bg-[#FF6B6B] rounded-full transition"></span>Chính sách bảo mật</a></li>
                <li><a href="/dieu-khoan-su-dung" className="text-gray-400 hover:text-white transition text-sm flex items-center gap-2 group"><span className="w-1 h-1 bg-gray-600 group-hover:bg-[#FF6B6B] rounded-full transition"></span>Điều khoản sử dụng</a></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h5 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Liên Hệ</h5>
              <ul className="space-y-3 text-sm text-gray-400">
                <li className="flex items-center gap-3"><span className="text-lg">📧</span> jenyao.ttyt@gmail.com</li>
                <li className="flex items-center gap-3"><span className="text-lg">🌐</span> vuvumiu.uk</li>
                <li className="flex items-center gap-3"><span className="text-lg">📍</span> Việt Nam</li>
              </ul>
            </div>
          </div>

          {/* Divider */}
          <div className="h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent mb-6"></div>

          {/* Bottom */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-gray-500 text-center md:text-left">
              © 2026 Vuvumiu. All rights reserved. Đối tác Shopee Affiliate Program.
            </p>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500">Powered by</span>
              <div className="bg-gradient-to-r from-[#EE4D2D] to-[#FF6633] px-4 py-1.5 rounded-lg flex items-center gap-2 shadow-lg shadow-[#EE4D2D]/20">
                <span className="text-white font-bold text-sm">Vuvumiu</span>
              </div>
            </div>
          </div>
        </div>
      </footer >

      {/* Login Modal Overlay */}
      {
        showLogin && !user && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3E2723]/90 backdrop-blur-md p-4 animate-fade-in">
            <div className="relative w-full max-w-md">
              <button
                onClick={() => setShowLogin(false)}
                className="absolute -top-10 right-0 text-white/50 hover:text-white flex items-center gap-1 transition-colors"
              >
                <X className="w-6 h-6" /> Đóng
              </button>
              <Login onLogin={(u) => {
                setUser(u);
                localStorage.setItem('shopee_hunter_user', JSON.stringify(u));
                setShowLogin(false);
                showNotification(`Chào mừng ${u.username} quay trở lại!`);
              }} />
            </div>
          </div>
        )
      }

      {/* Admin Dashboard Overlay */}
      {
        showAdmin && user?.rank === 'Admin' && (
          <AdminDashboard user={user} onClose={() => setShowAdmin(false)} />
        )
      }

      <CommunityBubble />
      <AffiliateBubble />

      {/* Floating Kawaii Decorations - Desktop only */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden hidden md:block">
        <span className="kawaii-star" style={{ top: '10%', left: '5%', animationDelay: '0s' }}>⭐</span>
        <span className="kawaii-star" style={{ top: '20%', right: '10%', animationDelay: '0.5s' }}>✨</span>
        <span className="kawaii-star" style={{ top: '50%', left: '3%', animationDelay: '1s' }}>💖</span>
        <span className="kawaii-star" style={{ top: '70%', right: '5%', animationDelay: '1.5s' }}>🌸</span>
        <span className="kawaii-star" style={{ bottom: '20%', left: '8%', animationDelay: '2s' }}>💕</span>
        <span className="kawaii-star" style={{ bottom: '10%', right: '15%', animationDelay: '2.5s' }}>✿</span>
      </div>
    </div >
  );
};

export default App;
