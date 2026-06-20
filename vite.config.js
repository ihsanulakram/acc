import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/affiliate-api': {
        target: 'https://affiliate.shopee.co.id',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/affiliate-api/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            // Inject Headers
            proxyReq.setHeader('accept', 'application/json, text/plain, */*');
            proxyReq.setHeader('accept-language', 'vi-VN,vi;q=0.9,fr-FR;q=0.8,fr;q=0.7,en-US;q=0.6,en;q=0.5');
            proxyReq.setHeader('af-ac-enc-dat', '3cc92eaa1504b490');
            proxyReq.setHeader('af-ac-enc-sz-token', 'S6LvAWaemXPSvMRTDaGVXg==|6948nLAOT+26q48vxxbRLPXxR7chLS0GapBUHus0/csZuxUcX9hCF0S7/MdXx7j9ONx4l5sMtZU=|56p4k0tlnk3eeW6N|08|3');
            proxyReq.setHeader('affiliate-program-type', '1');
            proxyReq.setHeader('content-type', 'application/json; charset=UTF-8');
            proxyReq.setHeader('csrf-token', 'm8WbABcu-DgvVz3wFGal0a6CaVx5cwjNJRBk');
            proxyReq.setHeader('origin', 'https://affiliate.shopee.co.id');
            proxyReq.setHeader('priority', 'u=1, i');
            proxyReq.setHeader('referer', 'https://affiliate.shopee.co.id/offer/custom_link');
            proxyReq.setHeader('sec-ch-ua', '"Chromium";v="142", "Google Chrome";v="142", "Not_A Brand";v="99"');
            proxyReq.setHeader('sec-ch-ua-mobile', '?1');
            proxyReq.setHeader('sec-ch-ua-platform', '"Android"');
            proxyReq.setHeader('sec-fetch-dest', 'empty');
            proxyReq.setHeader('sec-fetch-mode', 'cors');
            proxyReq.setHeader('sec-fetch-site', 'same-origin');
            proxyReq.setHeader('user-agent', 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36');
            proxyReq.setHeader('x-sap-ri', '6da03669201b5fb966e9a2360501956466fe30f92ec8ee754246');
            proxyReq.setHeader('x-sap-sec', 'gNatKtEweoEIPeCnOosnOeBnvohDOSvnFYsxOrCnposNOECneoh3OkWnoooVOrBnWosEOHsn/Yo4OoKnMohkOkln6YooOpInHoovOrnntosoOenn3ooCOEKnn0o8Opln4ohsOknn+YoDOOnnsohzOefn+qh7OHnnEqhqOHKn3Ys+OoDnroh7OosnyoOnOosnOoHkKgZxOosnN8n7Of6lOqsnOosnTSej28fQOqsnSoInOSIZ3AnnOsV6BoOnOosntzsnOksROohb4LnqOosnGK6OLosnO5sqOosfOYsncnKE0YsnOI8WO0snEoInOosnlvtmFAiHOosn3FUPwHxEO0snOohIThstOopoR0oEiJM4PIDkOebEOqsnOohB2qnuOooQO0snOo23SH5ZjN91p1TnOosH4IQnOoonXPu4eZ8WUWAzU4b8kR1/rxt+QIFmWkR6k4CIclB4vF7+ptWLEOsc+GdJuzgpQAfsXCtC8k3OR/XxFpxF3FmUPv2FSvrqOmuQJvGGAiwXmeXn9NL0cisjnoKlTKbsZqmDR8hcQ9rDigGJLX0v9+DpcjKPYQ9le9y+Nk8OqiHGV5wX4kthMB0NIFzp9uevQJJPThW+wtSDRpPdrbE8uRgc9inimlF8ThzsIgSTG2wl1a6xBPSUghDCNCCi/xO5XcAoeftjcJQQRFeiQteppXSEHWJxZFbXtzECkEZtbrE8L1wBjJ8XEjxnkosnOkE5RLac8nPWPosnOJN2r7opOosnh4HvsMLSvp/e8hI0XYVByvFet4kO9WDx/KeWwNaQH3qSCNcoKm+DqcG77HAOWKGeuJs1ELc2AHz40xnBGDprZkWrR7aK9jr+n/b9ICDqyYZ71ZbiC9Nk5lQZPDyjOhHEt8P4Uzw5VI0vkWWHP4gv0SJwBFIRkC1DUR1RU1w1DmI0k3cHjr64jrWvoU0zR9iKXbEFUAKRUFc4QU31RJ9pL7FITqsvOosnktUSKqxnOohieab3Uig2OHlO+Q96OosnOosnOosnOohGOosno1nQFyTf33xU/ui6nXnxdumpJm5lD3ZhsaPjAJwgp6CqL0uNt9nePHD7+j9MWplm+aOYqQAjo0Q5eaXNa4DqOLK7dfAcGxtrdC8jAgbQ2o3qOosnOosnOosnOoswOosnkvsmvDrGHSsTooq2CdnBQ73KJ0sEOosnr/JTC8wy0YJ1EwzOVN3POon6c89By/lgRxKgClTtS6eiE2VJOosnOhnnOohwHwzpY58EO6to4PuOyGFbQx3uw8aALoJlE75kY9CNPql058VIzvnnd/hD1DYW2bhme1AJYzF5PYsnOosWOosnTOWghu0MRLKnOosnOosnOpvnOosq5f8aSBljH61S0s0dFqIMr1N2noZ53gmbOosnkosnOED17zTT1Hx/kosnOhv3KGB7eLs6OosnOs==');
            proxyReq.setHeader('x-sz-sdk-version', '1.12.21');

            // Inject Cookies
            const cookies = {
              '_QPWSDCXHZQA': 'e53c4185-edaa-4756-949c-33bf0f1a8ad8',
              'REC7iLP4Q': '8a59afd1-a533-409e-a0be-cdd2cec32403',
              '_gcl_au': '1.1.1302215115.1762071733',
              '_fbp': 'fb.1.1762071733277.63455226060769444',
              'SPC_F': 'z3KY4YoxrZD8022tCyuWy1rLUxJVZ4hS',
              'REC_T_ID': '0f6342d6-b7c5-11f0-9c05-46861c6ef179',
              'SPC_CLIENTID': 'ejNLWTRZb3hyWkQ4rvejritthrdmrzhs',
              '_hjSessionUser_868286': 'eyJpZCI6ImMzNWNkODBhLWY1ZGQtNTRmZS1hOGE0LTU4NDE2ZGMzYjJjOSIsImNyZWF0ZWQiOjE3NjIxMDA2Mzk4MjAsImV4aXN0aW5nIjp0cnVlfQ==',
              '_gid': 'GA1.2.1552068214.1762590957',
              'SPC_SI': 'BMP5aAAAAABic29KSDBFZ9P4iAIAAAAANk9KVHdWTlo=',
              '_ga_VYF4T4BCNH': 'GS2.1.s1764000692$o1$g0$t1764000692$j60$l0$h0',
              '_med': 'affiliates',
              '_ga_QLZF8ZGF0S': 'GS2.1.s1764690892$o1$g0$t1764690898$j54$l0$h0',
              'SPC_ST': '.cHJma0VhNWhSVzRDRFFCYnKunBea0ZGzrGVPC/a3qxwK182ofXKADn3PN4t/R6OiP2bbL46TsLPa0TrSLjWZvX6edKwe0GtIY2z47zx2AB3cngUm4LRwzHvGPExlpsV9ytD6FuJFkMDTkSXDV+a9gBHMs+aT6pShzaOjXTGrmlIuvXuvjbSi3c7Yk9aWCu8oYLN9e3N9uaov35CoRae8ogMG1gkAA83M7Ilg5gyJVgnkSFktW7AaJLNHh2S8AMtLkAK0pe4KMrmlnoRftpeKbQ==',
              'SPC_U': '815647921',
              'SPC_T_ID': 'TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=',
              'SPC_T_IV': 'RUFlTWNWSG9ydXF4Nmp1WA==',
              'SPC_R_T_ID': 'TwGv+sAld3aUEdBOfehu5xh0xEu4YoH1ts++M3V4U9m4Z2GwrS9LP/j7VXJ1KCvXVrealOZiANNXeZhUmgs+UOD4mtOcZuYz62zALZ34ZjaGzbRde9VacAu54gGlRLwsUgCAtde6oGcfjUWGY5JKVydah0eeUTVXZmF2nM92DU4=',
              'SPC_R_T_IV': 'RUFlTWNWSG9ydXF4Nmp1WA==',
              'csrftoken': 'XYW0mwd1EOfnQLibD3K9j4dXAxsxvWqA',
              'language': 'vi',
              '_sapid': '89d8fb953dccfcfc8c8537977781d4f2d4ebbf542f7ab02d6006ec23',
              'SPC_CDS_CHAT': '34553008-f783-4964-a235-cc4ef31e40d6',
              'shopee_webUnique_ccd': 'qwmxRMpxTgxkGef6PUPTaA%3D%3D%7C5d48nLAOT%2B26q48vxxbRLPXxR7chLS0GapBUHqPJwMsZuxUcX9hCF0S7%2FMdXx7j9ONx4l5sMtZU%3D%7C56p4k0tlnk3eeW6N%7C08%7C3',
              'ds': 'd62302b1a523735c55508212a3dd4b57',
              'AMP_TOKEN': '%24NOT_FOUND',
              '_ga': 'GA1.2.599776247.1762071733',
              '_dc_gtm_UA-61914164-6': '1',
              '_hjSession_868286': 'eyJpZCI6IjIzZGI0MDg4LWVhZTktNGZiMC1hYTA0LWI0Mjg5YmUxNzhmNyIsImMiOjE3NjUxODc2ODY1OTksInMiOjAsInIiOjAsInNiIjowLCJzciI6MCwic2UiOjAsImZzIjowLCJzcCI6MX0=',
              'SPC_EC': '.S3BQbk5wOWhFZ1RwT3pyQt1ZKVWchCqPpcEotItlhVQwe+FyqP6cZWqnKpIW6yyQeaeKndm00prrd4vWwNBI3GYWxuXEjVrf97VoWeupbXqCSlWw259e0V0eEkOCV3vuePfvmRGi9R2Uq+psSDLSbObDL0zYozIDW+IIQnR8KutP5Sq3pVPc3ddNsB7DUXm9aIRBa3c7Ugw5PViKpUP8+MP77E4kzifandA2VHzlPygWPCN6ltE4ruz/fue/oPB4FBu8szer3EQ7ldlFfligFw==',
              '_ga_4GPP1ZXG63': 'GS2.1.s1765187685$o222$g0$t1765187693$j52$l0$h1616127086'
            };
            const cookieString = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
            proxyReq.setHeader('cookie', cookieString);
          });
        }
      }
    }
  }
})
