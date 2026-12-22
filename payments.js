// =====================================================================
// Subscriptions & Payments: pay once, spend tokens.
// Tabs: Buy tokens, Rewards (tasks, token codes and coupons), History. Receipts open from History and after every payment.
// The balance, coupons and history live on the server (see supabase-tokens.sql):
//   token_overview(), redeem_coupon(p_coupon_id), claim_task(p_task_id), redeem_code(p_code)
// Tokens are added by the paystack-verify function after a successful token_pack payment.
// =====================================================================
(function(){
  // QR code generator (qrcode-generator by Kazuhiko Arase, MIT licence), used by the receipt ticket
  var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=M(t);break;case"Alphanumeric":e=x(t);break;case"Byte":e=m(t);break;case"Kanji":e=L(t);break;default:throw"mode:"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+","+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<f.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=f.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},f.createSvgTag=function(t,r,e,n){var o={};"object"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l="";for(c="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",l+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',l+=o.scalable?"":' width="'+g+'px" height="'+g+'px"',l+=' viewBox="0 0 '+g+" "+g+'" ',l+=' preserveAspectRatio="xMinYMin meet"',l+=n.text||e.text?' role="img" aria-labelledby="'+y([n.id,e.id].join(" ").trim())+'"':"",l+=">",l+=n.text?'<title id="'+y(n.id)+'">'+y(n.text)+"</title>":"",l+=e.text?'<description id="'+y(e.id)+'">'+y(e.text)+"</description>":"",l+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',l+='<path d="',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+="M"+(i*t+r)+","+u+c);return l+='" stroke="transparent" fill="black"/>',l+="</svg>"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=f.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=y(e),o+='"'),o+="/>"};var y=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={"██":"█","█ ":"▀"," █":"▄","  ":" "},l={"██":"▀","█ ":"▀"," █":" ","  ":" "},h="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",h+=t<1&&r+1>=c?l[i]:g[i];h+="\n"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join("▀"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join("██"),l=Array(t+1).join("  "),h="",s="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s="",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+"\n"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?"black":"white",t.fillRect(o*r,n*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw"eof";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+" != "+r;return i}(),n="?".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];"number"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw"mode:"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw"glog("+t+")";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+"/"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw"bad rs block @ typeNumber:"+e+"/errorCorrectionLevel:"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw"sjis not supported.";!function(){var t=n("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r="";r+="[";for(var e=0;e<t.length;e+=1)e>0&&(r+=","),r+=t[e];return r+="]"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw"unexpected end of file./"+o}var t=r.charAt(e);if(e+=1,"="==t)return o=0,-1;t.match(/^\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString("GIF87a"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(";")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw"length over";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw"dup key:"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n="",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+="="},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return t}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});
  // Starts at GH₵20 for 100 tokens (GH₵0.20 per token, Spark). Bigger packs cost less per token.
  // Keep in sync with the token pack list in the paystack-verify function.
  var BASE_RATE = 0.20;
  var PACKS = [
    { id: 'mini',    name: 'Spark',       tokens: 100,  price: 20  },   // 0.20 / token
    { id: 'starter', name: 'Focus',       tokens: 200,  price: 38  },   // 0.19
    { id: 'popular', name: 'Boost',       tokens: 500,  price: 90  },   // 0.18
    { id: 'value',   name: 'Term',        tokens: 1000, price: 170 },   // 0.17
    { id: 'pro',     name: 'Honours',     tokens: 2000, price: 320 },   // 0.16
    { id: 'mega',    name: 'Distinction', tokens: 4000, price: 600 }    // 0.15
  ];
  var CEDI = '\u20b5';
  var S = {
    tab: 'buy', pack: 'starter', busy: false,
    loaded: false, loading: false, missing: false,
    balance: 0, usedWeek: 0, redeemed: 0,
    earned: 0, rw: null, tasks: [], codeInput: '', coupons: [], history: []
  };
  window.payState = S;
  window.PAY_PACKS = PACKS;

  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function num(n){ return Number(n || 0).toLocaleString('en-US'); }
  function money(n){ return 'GH' + CEDI + Number(n || 0).toFixed(2); }
  function packById(id){ for (var i = 0; i < PACKS.length; i++) if (PACKS[i].id === id) return PACKS[i]; return PACKS[1]; }

  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONTHS_LONG = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  function p2(n){ return (n < 10 ? '0' : '') + n; }
  function timeOf(d){ var h = d.getHours(), m = d.getMinutes(); return p2(h % 12 || 12) + ':' + p2(m) + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function dayShort(d){ return p2(d.getDate()) + ' ' + MONTHS[d.getMonth()]; }
  function dayLong(d){ return p2(d.getDate()) + ' ' + MONTHS[d.getMonth()].toUpperCase() + ' ' + d.getFullYear(); }
  function dateLabel(ms){ var d = new Date(ms); return isNaN(d) ? '' : dayShort(d) + ' \u00b7 ' + timeOf(d); }
  function expiryLabel(ms){ var d = new Date(ms); return isNaN(d) ? '' : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  // ---- Icons (thin outline, same family as Settings) ----
  var IC = {
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
  };
  if (typeof STG_PATHS !== 'undefined') { STG_PATHS.bolt = IC.bolt; }
  function ico(name, size, sw){ return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>'; }

  // ---- Barcode (decorative, drawn from a code so each ticket and receipt looks its own) ----
  function bars(seed, count){
    var h = 2166136261, out = [];
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    for (var j = 0; j < count; j++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out.push(1 + ((h >>> 16) % 4)); }
    return out;
  }
  function barcodeSVG(seed, count, height, color){
    var w = bars(String(seed), count || 40), x = 0, rects = '';
    w.forEach(function(b, i){ if (i % 2 === 0) rects += '<rect x="' + x + '" y="0" width="' + b + '" height="100"/>'; x += b; });
    return '<svg viewBox="0 0 ' + x + ' 100" preserveAspectRatio="none" width="100%" height="' + (height || 28) + '" fill="' + (color || 'currentColor') + '" aria-hidden="true">' + rects + '</svg>';
  }

  // ---- Data ----
  function payLoad(force){
    if (S.loading) return S.inflight;
    if (S.loaded && !force && !(S.missing && Date.now() - (S.at || 0) > 30000)) return Promise.resolve(S);
    S.loading = true;
    S.inflight = (async function(){
      try {
        var sb = getSupabaseClient();
        if (!sb) throw new Error('no client');
        var __ses = await sb.auth.getSession();
        if (!(__ses && __ses.data && __ses.data.session)) throw new Error('not signed in');
        var r = await sb.rpc('token_overview');
        if (r.error || !r.data) throw new Error((r.error && r.error.message) || 'empty');
        var d = r.data;
        S.balance = Number(d.balance || 0);
        S.usedWeek = Number(d.usedWeek || 0);
        S.redeemed = Number(d.redeemed || 0);
        S.earned = Number(d.tokensEarned || 0);
        S.rw = d.rewards ? { unlocked: !!d.rewards.unlocked, rate: Number(d.rewards.ratePct || 20), allowance: Number(d.rewards.allowance || 0), earned: Number(d.rewards.earned || 0), remaining: Number(d.rewards.remaining || 0) } : null;
        S.tasks = (d.tasks || []).map(function(t){ return { id: t.id, title: t.title || '', detail: t.detail || '', tokens: Number(t.tokens || 0), progress: Number(t.progress || 0), goal: Math.max(1, Number(t.goal || 1)), status: t.status === 'claimed' ? 'claimed' : (t.status === 'ready' ? 'ready' : 'open'), special: !!t.special, endsAt: t.endsAt ? new Date(t.endsAt).getTime() : null }; });
        S.coupons = (d.coupons || []).map(function(c){ return { id: c.id, code: c.code, tokens: Number(c.tokens || 0), note: c.note || '', expiresAt: c.expiresAt ? new Date(c.expiresAt).getTime() : null }; });
        S.history = (d.history || []).map(function(h){ return { id: h.id, kind: h.kind, title: h.title || '', detail: h.detail || '', tokens: Number(h.tokens || 0), amount: h.amount == null ? null : Number(h.amount), method: h.method || '', reference: h.reference || '', couponCode: h.couponCode || '', at: h.at ? new Date(h.at).getTime() : Date.now(), balanceAfter: h.balanceAfter == null ? null : Number(h.balanceAfter) }; });
        S.missing = false; S.loaded = true; window.__tokensLive = true;
      } catch (e) {
        S.missing = true; S.loaded = true; window.__tokensLive = false;
      }
      S.loading = false; S.inflight = null; S.at = Date.now();
      try { if (typeof wsCredits === 'function') wsCredits(); } catch (e) {}
      payNotifyRewards();
      return S;
    })();
    return S.inflight;
  }
  window.payLoad = payLoad;

  // Referral links are retired: drop any code an old link left behind
  try { localStorage.removeItem('stitchRef'); } catch (e) {}

  // ---- Screen ----
  /* A re-render goes through openOverlay(), which calls paymentsOnOpen(). That used to start a fresh
     payLoad(true) whose .then(payRerender) re-rendered again: an endless fetch -> re-render loop that rebuilt
     the whole page (header included) after every server round trip, so the header jumped and the scroll
     position fought the finger. paymentsOnOpen() now ignores opens that come from our own re-render. */
  var payRendering = false;
  function payRerender(){
    if (payDown) { setTimeout(payRerender, 120); return; }
    if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'payments' && typeof rerenderOverlayKeepScroll === 'function') {
      payRendering = true;
      try { rerenderOverlayKeepScroll('payments'); } finally { payRendering = false; }
    }
    try { if (typeof stgRefreshProRow === 'function') stgRefreshProRow(); } catch (e) {}
  }
  window.openPayments = function(tab){
    if (tab === 'refer') tab = 'rewards';
    if (tab && /^(buy|rewards|history)$/.test(tab)) S.tab = tab;
    if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'profileMenu') openOverlayFrom('profileMenu', 'payments');
    else openOverlay('payments');
  };
  window.paymentsOnOpen = function(){
    if (payRendering) return;
    if (!S.loaded) payLoad().then(payRerender);
    else if (!S.loading) payLoad(true).then(payRerender);
  };
  window.paySetTab = function(t){ S.tab = t; payRerender(); var sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0; };
  /* Picking a pack updates the cards and the Buy button in place: no full re-render, so a click is never lost
     when the page refreshes in the background, and the cards do not flicker or jump. */
  window.paySetPack = function(id){
    if (S.busy) return;
    S.pack = id;
    var cards = document.querySelectorAll('#overlay .pay-pack');
    if (!cards.length) { payRerender(); return; }
    cards.forEach(function(c){
      var oc = c.getAttribute('onclick') || '', on = oc.indexOf("'" + id + "'") > -1;
      c.classList.toggle('on', on); c.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var cur = packById(id), b = document.getElementById('pay-buy-btn');
    if (b && cur) b.textContent = 'Buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price;
  };
  /* A background refresh must never swap the page out while a button is held down (that drops the click) */
  var payDown = false;
  document.addEventListener('pointerdown', function(){ payDown = true; }, true);
  document.addEventListener('pointerup', function(){ setTimeout(function(){ payDown = false; }, 60); }, true);
  document.addEventListener('pointercancel', function(){ payDown = false; }, true);

  function tabsHTML(){
    var t = [['buy', 'Buy tokens'], ['rewards', 'Rewards'], ['history', 'History']];
    return '<div class="pay-tabs" role="tablist">' + t.map(function(x){ return '<button role="tab" aria-selected="' + (S.tab === x[0]) + '" class="pay-tab filter-pill flex-shrink-0' + (S.tab === x[0] ? ' on' : '') + '" onclick="paySetTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  }

  function notSetUpHTML(){
    return '<div class="pay-note">Tokens aren\'t on for your account yet.</div>';
  }

  function buyHTML(){
    var cur = packById(S.pack);
    var cards = PACKS.map(function(p){
      var on = p.id === S.pack;
      return '<div class="pay-pack' + (on ? ' on' : '') + '" onclick="paySetPack(\'' + p.id + '\')" role="radio" aria-checked="' + on + '" tabindex="0">' +
        '<span class="pay-radio"><i></i></span>' +
        '<div class="pay-pack-l"><div class="pay-pack-n">' + p.name + '</div><div class="pay-pack-t">' + num(p.tokens) + ' tokens</div></div>' +
        '<div class="pay-pack-r"><div class="pay-pack-p">GH' + CEDI + p.price + '</div><div class="pay-pack-u">' + CEDI + (p.price / p.tokens).toFixed(2) + ' / token</div></div>' +
        '<button class="pay-pack-buy" onclick="event.stopPropagation();paySetPack(\'' + p.id + '\');payStart(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Buy tokens</button>' +
      '</div>';
    }).join('');
    var low = S.balance;
    return '<div class="pay-buy">' +
      '<div class="pay-buy-l">' +
        '<div class="pay-card pay-bal"><div class="pay-k">TOKEN BALANCE</div><div class="pay-big">' + num(S.balance) + '</div><div class="pay-sub">tokens available<span class="pay-desk-only"> \u00b7 never expire</span></div>' +
        '<div class="pay-chips"><span>Used this week \u00b7 ' + num(S.usedWeek) + '</span><span>Redeemed \u00b7 ' + num(S.redeemed) + '</span></div></div>' +
        '<div class="pay-info"><div class="pay-h">What you get with tokens</div><p>Use tokens for Stittch Tutor and Workspace AI.</p></div>' +
      '</div>' +
      '<div class="pay-buy-r"><div class="pay-h">Token packs</div><div class="pay-packs" role="radiogroup">' + cards + '</div></div>' +
      '<div class="pay-cta">' + (typeof stitchSlideHTML === 'function' ? stitchSlideHTML({ id: 'pay-buy-btn', cls: 'pay-go', label: 'Slide to buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price, go: 'payStart(this)', reveal: 'Keep going', ready: 'Let go to pay', why: S.missing ? 'Tokens aren\'t on for your account yet.' : '', whyTitle: 'Tokens unavailable' }) : '<button id="pay-buy-btn" class="pay-go" onclick="payStart(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price + '</button>') + '</div>' +
    '</div>';
  }

  var TIX = [['#c77dff','#7aa7ff'], ['#ffb347','#ff7a9c'], ['#34e0b8','#3fa9f5'], ['#ff9f6b','#ff7a8a'], ['#2fd4c0','#5aa8ff'], ['#b57cf0','#7fb2ff']];
  function ticketHTML(c, i){
    var g = TIX[i % TIX.length];
    return '<div class="pay-tix-w"><div class="pay-tix" role="button" tabindex="0" onclick="payRedeem(\'' + esc(c.id) + '\')" style="--ta:' + g[0] + ';--tb:' + g[1] + ';">' +
      '<div class="pay-tix-s"><span>TOKENS</span></div>' +
      '<div class="pay-tix-m"><div class="pay-tix-top"><div class="pay-tix-n">' + num(c.tokens) + '</div><div class="pay-tix-note">' + esc(c.note) + (c.expiresAt ? '<br>Expires ' + esc(expiryLabel(c.expiresAt)) : '') + '</div></div>' +
      '<div class="pay-tix-bar">' + barcodeSVG(c.code, 46, 36, '#1b1b1f') + '</div><div class="pay-tix-code">' + esc(c.code) + '</div></div></div></div>';
  }

  // Rewards are a thank-you on top of purchases: locked until the first purchase, then capped at a share of what was bought
  function rwLocked(){ return !!(S.rw && !S.rw.unlocked); }
  function rwShort(t){ return !!(S.rw && S.rw.unlocked && S.rw.remaining < t.tokens); }
  function rewardStatusHTML(){
    if (!S.rw) return '';
    if (!S.rw.unlocked) {
      return '<div class="pay-card"><div class="pay-k">REWARDS LOCKED</div>' +
        '<p class="pay-fine" style="margin-top:6px">Rewards are a thank-you for buying tokens. Buy your first pack to unlock them.</p>' +
        '<button class="pay-task-go" style="margin-top:10px" onclick="paySetTab(\'buy\')">Buy tokens</button></div>';
    }
    return '<div class="pay-card"><div class="pay-k">REWARD ALLOWANCE</div><div class="pay-big sm">' + num(S.rw.remaining) + '</div>' +
      '<div class="pay-sub">tokens left to earn \u00b7 ' + num(S.rw.earned) + ' of ' + num(S.rw.allowance) + ' used</div>' +
      '<p class="pay-fine" style="margin-top:8px">You can earn back up to ' + S.rw.rate + '% of the tokens you buy. Buy more to raise it.</p></div>';
  }
  function rwErrorMsg(r, what){
    var e = rpcMsg(r), d = (r && r.data) || {};
    if (e === 'buy_first') return ['Rewards unlock after you buy tokens. Buy your first pack, then come back to ' + what + '.', 'Buy tokens first'];
    if (e === 'cap') return [d.needTokens ? 'This reward is above your allowance. Buy about ' + num(d.needTokens) + ' more tokens to unlock it.' : 'You have used your reward allowance. Buy more tokens to earn more.', 'Allowance reached'];
    return null;
  }
  function taskHTML(t){
    var pct = Math.max(0, Math.min(100, Math.round(t.progress / t.goal * 100)));
    var claimed = t.status === 'claimed', ready = t.status === 'ready';
    var btn = claimed ? '<span class="pay-task-done">Claimed</span>'
      : (ready ? ((rwLocked() || rwShort(t)) ? '<button class="pay-task-go" aria-disabled="true" onclick="payWhy(this,\'' + (rwLocked() ? 'locked' : 'short') + '\')">' + (rwLocked() ? 'Locked' : 'Needs more tokens') + '</button>' : '<button class="pay-task-go" onclick="payClaimTask(\'' + esc(t.id) + '\',this)">Claim</button>') : '<span class="pay-task-lock">' + Math.min(t.progress, t.goal) + '/' + t.goal + '</span>');
    return '<div class="pay-task' + (claimed ? ' done' : '') + (t.special ? ' special' : '') + '">' +
      '<div class="pay-task-m"><div class="pay-task-t">' + esc(t.title) + '</div>' +
      (t.detail ? '<div class="pay-task-d">' + esc(t.detail) + '</div>' : '') +
      (t.goal > 1 && !claimed ? '<div class="pay-task-bar"><i style="width:' + pct + '%"></i></div>' : '') +
      '<div class="pay-task-r">Reward \u00b7 ' + num(t.tokens) + ' token coupon' + (t.endsAt && !claimed ? ' \u00b7 Ends ' + esc(expiryLabel(t.endsAt)) : '') + '</div></div>' +
      '<div class="pay-task-a">' + btn + '</div></div>';
  }

  // Only rewards that are ready show up; progress stays hidden until then
  function readyTasks(){ return S.tasks.filter(function(t){ return t.status === 'ready'; }); }
  // Each ready reward lands in the notification panel once (same id = never repeated or re-announced)
  function payNotifyRewards(){
    try {
      if (typeof addNotif !== 'function' || S.missing) return;
      readyTasks().forEach(function(t){
        addNotif({ id: 'reward-ready-' + t.id, type: 'reward', icon: 'gift', name: 'Reward ready',
          message: t.title + ': your ' + num(t.tokens) + ' token coupon is ready to claim.', route: 'payments', tab: 'rewards' });
      });
    } catch (e) {}
  }
  window.payNotifyRewards = payNotifyRewards;
  // Check in the background so the bell lights up without opening Subscriptions first
  function payBgCheck(){
    if (document.hidden || S.loading) return;
    payLoad(S.loaded && !S.missing && Date.now() - (S.at || 0) > 300000).then(payNotifyRewards).catch(function(){});
  }
  setTimeout(payBgCheck, 8000);
  setInterval(payBgCheck, 60000);

  function rewardsHTML(){
    return '<div class="pay-ref">' +
      '<div class="pay-ref-l">' +
        '<div class="pay-card pay-codebox"><div class="pay-k">HAVE A TOKEN CODE?</div>' +
        '<div class="pay-codein"><input id="pay-code-in" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="32" placeholder="Enter code" value="' + esc(S.codeInput) + '" oninput="payCodeInput(this.value)" onkeydown="if(event.key===\'Enter\')payRedeemCode()">' +
        '<button onclick="payRedeemCode(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Redeem</button></div>' +
        '<p class="pay-fine" style="margin-top:10px">Codes come from giveaways and events. One use each.</p></div>' +
        '<div class="pay-stats" style="grid-template-columns:1fr"><div class="pay-card"><b>' + num(S.earned) + '</b><span>Tokens earned</span></div></div>' +
        rewardStatusHTML() +
      '</div>' +
      '<div class="pay-ref-r">' +
        '<div class="pay-h">Tasks</div>' +
        (readyTasks().length ? '<div class="pay-tasks">' + readyTasks().map(taskHTML).join('') + '</div>' : '<div class="pay-empty">No rewards to claim right now. Tasks here take real effort and show up when they are done.</div>') +
        '<div class="pay-h">Your token coupons</div>' +
        (S.coupons.length ? '<div class="pay-tixgrid">' + S.coupons.map(ticketHTML).join('') + '</div>' : '<div class="pay-empty">No coupons yet. Rewards come from finishing tasks, and only after you buy tokens.</div>') +
      '</div></div>';
  }

  function histSplit(){
    var rows = S.history.slice().sort(function(a, b){ return b.at - a.at; });
    return rows;
  }
  function histIcon(k){ return k === 'purchase' ? 'bag' : 'bolt'; }
  function historyHTML(){
    var all = S.history;
    var bought = all.filter(function(r){ return r.kind === 'purchase'; });
    var boughtTok = bought.reduce(function(a, r){ return a + r.tokens; }, 0);
    var spent = bought.reduce(function(a, r){ return a + (r.amount || 0); }, 0);
    var coup = all.filter(function(r){ return r.kind === 'coupon'; });
    var coupTok = coup.reduce(function(a, r){ return a + r.tokens; }, 0);
    var rows = histSplit(), out = '', lastMonth = '';
    rows.forEach(function(r){
      var d = new Date(r.at), mk = MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
      if (mk !== lastMonth) { out += '<div class="pay-month">' + mk + '</div>'; lastMonth = mk; }
      var plus = r.tokens > 0;
      var paid = r.kind === 'purchase' ? money(r.amount) : '';
      var methodLabel = r.kind === 'coupon' ? 'Coupon' : (r.kind === 'use' ? 'Tokens' : r.method);
      var hasReceipt = r.kind !== 'use';
      var subDesk = r.kind === 'purchase' ? (r.reference ? 'Ref ' + esc(r.reference) : '') : (r.kind === 'coupon' ? esc([r.couponCode, r.detail].filter(Boolean).join(' \u00b7 ')) : esc(r.detail));
      var subMob = esc([dateLabel(r.at), r.kind === 'use' ? r.detail : (r.kind === 'coupon' ? r.couponCode : r.method)].filter(Boolean).join(' \u00b7 '));
      out += '<div class="pay-row ' + r.kind + '">' +
        (r.kind === 'coupon' ? '' : '<span class="pay-ri">' + ico(histIcon(r.kind), 22, 1.6) + '</span>') +
        '<div class="pay-rd pay-date">' + esc(dateLabel(r.at).replace(' \u00b7 ', ' \u00b7 ')) + '</div>' +
        '<div class="pay-rm"><div class="pay-rt">' + esc(r.title) + '</div><div class="pay-rs pay-mob">' + subMob + '</div><div class="pay-rs pay-desk">' + subDesk + '</div></div>' +
        '<div class="pay-rmeth pay-desk">' + esc(methodLabel) + '</div>' +
        '<div class="pay-rtok ' + (plus ? 'up' : 'dn') + '">' + (plus ? '+' : '\u2212') + num(Math.abs(r.tokens)) + '</div>' +
        '<div class="pay-rpaid">' + (r.kind === 'coupon' ? '<div class="pay-rplus">+' + num(Math.abs(r.tokens)) + '</div>' : '') + (paid ? '<div>' + paid + '</div>' : '') + (hasReceipt ? '<button class="pay-rlink" onclick="payOpenReceipt(\'' + esc(r.id) + '\')">Receipt \u203a</button>' : '') + '</div>' +
      '</div>';
    });
    return '<div class="pay-hist">' +
      '<div class="pay-sum pay-desk-only"><div class="pay-card"><div class="pay-k">TOKENS BOUGHT</div><div class="pay-big sm">' + num(boughtTok) + '</div><div class="pay-sub">' + bought.length + ' purchase' + (bought.length === 1 ? '' : 's') + ' \u00b7 ' + money(spent) + '</div></div>' +
      '<div class="pay-card"><div class="pay-k">FROM COUPONS</div><div class="pay-big sm">' + num(coupTok) + '</div><div class="pay-sub">' + coup.length + ' redeemed</div></div>' +
      '<div class="pay-card"><div class="pay-k">USED THIS WEEK</div><div class="pay-big sm">' + num(S.usedWeek) + '</div><div class="pay-sub">across Tutor and Workspace</div></div></div>' +
      '<div class="pay-table"><div class="pay-th pay-desk"><span>DATE</span><span>DETAILS</span><span>METHOD</span><span>TOKENS</span><span>PAID</span></div>' +
      (out || '<div class="pay-empty">Nothing here yet.</div>') + '</div></div>';
  }

  /* Desktop header trail: from the Workspace it reads Home | Subscriptions & Payments, from Settings it reads Settings | ... */
  function payCrumb(){
    var sh = document.getElementById('app-shell');
    if (sh && sh.classList.contains('classroom-active')) {
      return [['Home', "if (typeof wsRailGo === 'function') wsRailGo('home'); else closeOverlay();"], ['Subscriptions &amp; Payments']];
    }
    return [['Settings', "openOverlay('profileMenu')"], ['Subscriptions &amp; Payments']];
  }
  window.paymentsHTML = function(){
    var body = S.tab === 'rewards' ? rewardsHTML() : (S.tab === 'history' ? historyHTML() : buyHTML());
    var loading = (!S.loaded) ? '<div class="pay-note">Loading\u2026</div>' : '';
    var head = (typeof overlayHeader === 'function') ? overlayHeader('Subscriptions &amp; Payments', '20px', null, null, { hideOnScroll: true, right: true, deskCrumb: payCrumb() }) : '';
    return '<div class="flex-1 overflow-y-auto pay-page">' + head +
      '<div class="pay-wrap px-5"><div class="pay-subtitle">' + (S.tab === 'rewards' ? 'Rewards are a thank-you for buying tokens.' : 'Pay once. Spend tokens anywhere.') + '</div>' +
      tabsHTML() + (S.missing && S.loaded ? notSetUpHTML() : '') + loading + (S.loaded || S.tab ? body : '') + '</div></div>';
  };

  // ---- Actions ----
  window.payCodeInput = function(v){ S.codeInput = String(v || '').toUpperCase().replace(/[^A-Z0-9_-]/g, ''); };
  function rpcMsg(r){ return (r && r.data && r.data.error) || (r && r.error && r.error.message) || ''; }
  window.payWhy = function(el, kind){
    var m = {
      locked:  ['Rewards locked', 'Rewards unlock after you buy your first token pack.'],
      short:   ['Needs more tokens', 'Above your allowance. Buy more tokens to unlock it.'],
      code:    ['Enter a code', 'Enter the token code you received.'],
      badcode: ['Code not valid', 'It may have expired or been used.'],
      slow:    ['Too many tries', 'Please wait a few minutes and try again.'],
      missing: ['Tokens unavailable', 'Tokens aren\'t on for your account yet.']
    }[kind] || ['Tokens unavailable', 'Tokens aren\'t on for your account yet.'];
    if (typeof stitchWhy === 'function') stitchWhy(el, m[1], m[0]);
  };
  window.payClaimTask = async function(id, el){
    if (S.busy) return;
    S.busy = true;
    if (typeof stitchBusy === 'function') stitchBusy(el, 'Claiming');
    try {
      var r = await getSupabaseClient().rpc('claim_task', { p_task_id: id });
      if (r.error || !r.data || !r.data.ok) { var er = new Error(rpcMsg(r) || 'failed'); er.__r = r; throw er; }
      await payLoad(true);
      S.busy = false; payRerender();
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Task complete. A ' + num(r.data.tokens) + ' token coupon was added to Your token coupons.', 'Reward earned');
    } catch (e) {
      S.busy = false;
      if (typeof stitchBusy === 'function') stitchBusy(el, null);
      var tm = rwErrorMsg(e && e.__r, 'claim it');
      if (tm && typeof openAppAlertModal === 'function') { openAppAlertModal(tm[0], tm[1]); return; }
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Couldn\'t claim this. Finish the task first.', 'Not claimed');
    }
  };
  window.payRedeemCode = async function(el){
    if (S.busy) return;
    if (S.missing) { payWhy(el, 'missing'); return; }
    var code = String(S.codeInput || '').trim();
    var inp = document.getElementById('pay-code-in');
    var shakeRow = (inp && inp.closest && inp.closest('.pay-codein')) || inp;
    if (code.length < 4) { if (typeof stitchShake === 'function') stitchShake(shakeRow); payWhy(inp || el, 'code'); return; }
    S.busy = true;
    if (typeof stitchBusy === 'function') stitchBusy(el, 'Redeeming');
    try {
      var r = await getSupabaseClient().rpc('redeem_code', { p_code: code });
      if (r.error || !r.data || !r.data.ok) throw new Error(rpcMsg(r) || 'failed');
      S.codeInput = '';
      await payLoad(true);
      S.busy = false; payRerender();
      var row = S.history.filter(function(h){ return h.kind === 'coupon' && (h.id === r.data.historyId || h.couponCode === r.data.code); })[0];
      if (row) payOpenReceipt(row.id);
      else if (typeof openAppAlertModal === 'function') openAppAlertModal('+' + num(r.data.tokens) + ' tokens added to your balance.', 'Code redeemed');
    } catch (e) {
      S.busy = false;
      if (typeof stitchBusy === 'function') stitchBusy(el, null);
      if (typeof stitchShake === 'function') stitchShake(shakeRow);
      payWhy(inp || el, /rate_limited/i.test(String((e && e.message) || '')) ? 'slow' : 'badcode');
    }
  };

  window.payRedeem = async function(id){
    if (S.busy) return;
    S.busy = true;
    try {
      var r = await getSupabaseClient().rpc('redeem_coupon', { p_coupon_id: id });
      if (r.error || !r.data || !r.data.ok) throw new Error((r.data && r.data.error) || (r.error && r.error.message) || 'failed');
      await payLoad(true);
      S.busy = false; payRerender();
      var row = S.history.filter(function(h){ return h.kind === 'coupon' && (h.id === r.data.historyId || h.couponCode === r.data.code); })[0];
      if (row) payOpenReceipt(row.id);
      else if (typeof openAppAlertModal === 'function') openAppAlertModal('+' + num(r.data.tokens) + ' tokens added to your balance.', 'Coupon redeemed');
    } catch (e) {
      S.busy = false;
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Couldn\'t redeem this coupon. It may be expired or used.', 'Not redeemed');
    }
  };

  function payBuyBusy(label){
    if (typeof stitchBusy !== 'function') return;
    document.querySelectorAll('#pay-buy-btn, .pay-pack.on .pay-pack-buy').forEach(function(b){ stitchBusy(b, label); });
  }
  window.payStart = async function(el){
    if (S.busy) return;
    if (S.missing) { payWhy(el && el.isConnected ? el : document.getElementById('pay-buy-btn'), 'missing'); return; }
    var pack = packById(S.pack);
    var email = String((typeof currentUserEmail !== 'undefined' && currentUserEmail) || '').trim();
    if (!email) { openAppAlertModal('Please sign in again to pay.', 'Payment unavailable'); return; }
    S.busy = true;
    payBuyBusy('Opening checkout');
    try { await loadPaystackScript(); } catch (err) {
      S.busy = false; payBuyBusy(null);
      openAppAlertModal('Could not load the payment popup. Check your connection and try again.', 'Payment unavailable');
      return;
    }
    // Once a payment has gone through, the popup closing must not unlock the button while we are still confirming it
    function closePopup(fromPopState){ teardownPaystackPopup(fromPopState); if (S.verifying) return; S.busy = false; payBuyBusy(null); }
    var reference = 'stitchtok_' + pack.id + '_' + Date.now();
    var handler = window.PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY, email: email, amount: pack.price * 100, currency: 'GHS', ref: reference,
      metadata: { type: 'token_pack', pack: pack.id, tokens: pack.tokens, user_id: (typeof currentUserId !== 'undefined' && currentUserId) || '' },
      callback: function(response){ S.verifying = true; payBuyBusy('Confirming payment'); popModalBackHandler(false); payPendingReceipt(); verify(pack, response.reference); },
      onClose: function(){ closePopup(false); }
    });
    pushModalBackHandler(closePopup);
    handler.openIframe();
  };
  async function verify(pack, reference){
    try {
      var accessToken = await getAuthAccessToken();
      if (!accessToken) throw new Error('You need to be signed in to complete payment: please log in again.');
      var res = await fetch('https://' + SUPABASE_PROJECT_REF + '.supabase.co/functions/v1/paystack-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken, 'apikey': SUPABASE_ANON_KEY },
        body: JSON.stringify({ reference: reference })
      });
      var data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Payment verification failed (' + res.status + ')');
      if (!data.verified) throw new Error('Payment not confirmed. If charged, contact support with ref ' + reference + '.');
      S.busy = false;
      await payLoad(true);
      payRerender();
      var row = S.history.filter(function(h){ return h.reference === reference; })[0];
      if (row) payOpenReceipt(row.id);
      else { payCloseReceipt(true); openAppAlertModal(num(pack.tokens) + ' tokens were added to your balance.', 'Payment confirmed'); }
    } catch (err) {
      S.busy = false;
      payCloseReceipt(true);
      window.reportError && window.reportError(err, { call: 'payVerify', pack: pack.id });
      openAppAlertModal(err.message || 'Payment verification failed. Please try again.', 'Payment not confirmed');
    } finally {
      S.verifying = false; S.busy = false; payBuyBusy(null);
    }
  }

  // ---- Receipts ----
  // A receipt is a ticket in a bottom sheet: a short "Preparing your receipt" moment, then the ticket
  // rises in (header, route row, notched dashed dividers, QR, details, total). The PNG "print out" is
  // drawn from the same model with the same layout, so the picture and the screen always agree.
  var SANS = '"Montserrat",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  var T_INK = '#14161b', T_MUTE = '#9aa0ad', T_LINE = '#dfe2e8';
  // The real Stittch logo and wordmark (same artwork the PDFs use)
  function logoSrc(){ return (typeof STITCH_PDF_LOGO_B64 !== 'undefined' && STITCH_PDF_LOGO_B64) ? 'data:image/png;base64,' + STITCH_PDF_LOGO_B64 : ''; }
  function logoImage(){
    return new Promise(function(res){
      var src = logoSrc(); if (!src) { res(null); return; }
      var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src;
    });
  }
  function loadFonts(){
    try {
      if (document.fonts && document.fonts.load) return Promise.race([Promise.all([document.fonts.load('500 14px Montserrat'), document.fonts.load('700 14px Montserrat')]), new Promise(function(r){ setTimeout(r, 1500); })]).catch(function(){});
    } catch (e) {}
    return Promise.resolve();
  }
  function reduceMotion(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  // ---- QR (real and scannable; qrcode-generator, MIT, inlined above). Drawn as rounded dashes like the ticket reference ----
  function qrModel(text){
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), runs = [];
    function eye(r, c){ return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7); }
    for (var r = 0; r < n; r++) {
      var c = 0;
      while (c < n) {
        if (q.isDark(r, c) && !eye(r, c)) { var s = c; while (c < n && q.isDark(r, c) && !eye(r, c)) c++; runs.push([r, s, c - s]); }
        else c++;
      }
    }
    return { n: n, runs: runs, eyes: [[0, 0], [n - 7, 0], [0, n - 7]] };
  }
  function qrSVG(text, color){
    var m = qrModel(text), s = '';
    m.runs.forEach(function(u){ s += '<rect x="' + (u[1] + .04) + '" y="' + (u[0] + .04) + '" width="' + (u[2] - .08) + '" height=".92" rx=".44"/>'; });
    m.eyes.forEach(function(e){
      s += '<rect x="' + (e[1] + .5) + '" y="' + (e[0] + .5) + '" width="6" height="6" rx="1.9" fill="none" stroke="' + color + '" stroke-width="1"/>' +
           '<rect x="' + (e[1] + 2) + '" y="' + (e[0] + 2) + '" width="3" height="3" rx="1"/>';
    });
    return '<svg viewBox="0 0 ' + m.n + ' ' + m.n + '" fill="' + color + '" role="img" aria-label="Receipt QR code">' + s + '</svg>';
  }
  function rr(x, px, py, w, h, r){
    x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r);
    x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
  }
  function qrCanvas(x, text, px, py, size, color){
    var m = qrModel(text), k = size / m.n;
    x.fillStyle = color; x.strokeStyle = color;
    m.runs.forEach(function(u){ rr(x, px + (u[1] + .04) * k, py + (u[0] + .04) * k, (u[2] - .08) * k, .92 * k, .44 * k); x.fill(); });
    m.eyes.forEach(function(e){
      x.lineWidth = k; rr(x, px + (e[1] + .5) * k, py + (e[0] + .5) * k, 6 * k, 6 * k, 1.9 * k); x.stroke();
      rr(x, px + (e[1] + 2) * k, py + (e[0] + 2) * k, 3 * k, 3 * k, k); x.fill();
    });
  }

  function receiptNo(rec){
    var list = S.history.filter(function(h){ return h.kind !== 'use'; }).sort(function(a, b){ return a.at - b.at; });
    var i = list.findIndex(function(h){ return h.id === rec.id; });
    return String(i + 1).padStart(4, '0');
  }
  var METHOD_SHORT = { mobile_money: 'MoMo', 'mobile money': 'MoMo', momo: 'MoMo', card: 'Card', bank: 'Bank', bank_transfer: 'Transfer', 'bank transfer': 'Transfer', ussd: 'USSD', qr: 'QR' };
  function prettyMethod(s){
    s = String(s || '').trim();
    var k = s.toLowerCase();
    if (METHOD_SHORT[k]) return METHOD_SHORT[k];
    s = s.replace(/[_-]+/g, ' ');
    return s && s === s.toLowerCase() ? s.replace(/\b[a-z]/g, function(c){ return c.toUpperCase(); }) : s;
  }
  // What the QR opens: the person's own profile, the same link the profile "share / scan" QR uses (/u/<username>),
  // so scanning a receipt shows their profile. Only the public username goes in the link, never a coupon code or any
  // private detail. If the username isn't known yet, it falls back to the receipt check page (receipt.html, via /r/<id>).
  function myUsername(){
    try { var u = (typeof profileData !== 'undefined' && profileData && profileData.username) ? String(profileData.username).replace(/^@/, '').trim() : ''; return u; } catch (e) { return ''; }
  }
  function receiptLink(rec){
    var u = myUsername();
    return u ? 'https://stittch.com/u/' + encodeURIComponent(u) + '?s=r' : 'https://stittch.com/r/' + encodeURIComponent(rec.id); // ?s=r = scanned from a receipt (plays the flip animation)
  }
  // Small caption under the QR: the @username when the QR opens a profile, otherwise the receipt reference.
  function qrCaption(rec, fallback){ var u = myUsername(); return u ? '@' + u : fallback; }
  function receiptModel(rec){
    var d = new Date(rec.at), no = receiptNo(rec);
    var dateStr = dayShort(d) + ' ' + d.getFullYear(), timeStr = timeOf(d);
    var bal = rec.balanceAfter == null ? '' : num(rec.balanceAfter) + ' tokens';
    function compact(rows){ return rows.filter(function(r){ return r[1]; }); }
    if (rec.kind === 'coupon') {
      return { no: no, status: 'Free',
        left: { big: '+' + num(rec.tokens), a: 'Tokens added', b: dateStr },
        right: { big: 'Coupon', a: 'Reward', b: timeStr },
        rows: compact([['Coupon code', rec.couponCode || ''], ['New balance', bal]]),
        foot: ['Reward coupon', num(rec.tokens) + ' tokens'], ref: qrCaption(rec, rec.couponCode || rec.id),
        qr: receiptLink(rec), file: 'stitch-coupon-' + no };
    }
    var pk = PACKS.filter(function(p){ return p.tokens === rec.tokens; })[0];
    var name = pk ? pk.name : rec.title;
    return { no: no, status: 'Paid',
      left: { big: '+' + num(rec.tokens), a: 'Tokens added', b: dateStr },
      right: { big: prettyMethod(rec.method) || 'Paid', a: 'Payment', b: timeStr },
      rows: compact([['Reference', rec.reference || ''], ['New balance', bal]]),
      foot: [name + ' pack', 'GH' + CEDI + Number(rec.amount || 0).toFixed(2)], ref: qrCaption(rec, rec.reference || rec.id),
      qr: receiptLink(rec), file: 'stitch-receipt-' + no };
  }

  function ticketHTML(m){
    var logo = logoSrc();
    return '<div class="tk" id="tk-ticket">' +
      '<div class="tk-top">' +
        '<div class="tk-hd"><span class="tk-logo"' + (logo ? ' role="img" aria-label="Stittch" style="-webkit-mask-image:url(' + logo + ');mask-image:url(' + logo + ')"' : '') + '></span>' +
          '<span class="tk-no"><i>Receipt</i><b>#' + esc(m.no) + '</b></span></div>' +
        '<div class="tk-route">' +
          '<div class="tk-end"><b>' + esc(m.left.big) + '</b><span>' + esc(m.left.a) + '</span><span>' + esc(m.left.b) + '</span></div>' +
          '<div class="tk-end r' + (m.right.big.length > 12 ? ' sm' : '') + '"><b>' + esc(m.right.big) + '</b><span>' + esc(m.right.a) + '</span><span>' + esc(m.right.b) + '</span></div>' +
        '</div>' +
        (m.course ? '<div class="tk-course">' + (m.course.img ? '<img src="' + esc(m.course.img) + '" alt="">' : '<span class="tk-cic">' + ico('receipt', 22, 1.8) + '</span>') + '<div><b>' + esc(m.course.title) + '</b>' + (m.course.by ? '<span>By ' + esc(m.course.by) + '</span>' : '') + '</div></div>' : '') +
      '</div>' +
      '<div class="tk-sep"></div>' +
      '<div class="tk-qr">' + qrSVG(m.qr, T_INK) + '<small>' + esc(m.ref) + '</small></div>' +
      '<div class="tk-sep"></div>' +
      '<div class="tk-bot">' +
        (m.screenRows || m.rows).map(function(r){ return '<div class="tk-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
        '<div class="tk-foot"><span>' + esc(m.foot[0]) + '</span><b>' + esc(m.foot[1]) + '</b></div>' +
      '</div></div>';
  }

  var currentModel = null, prepTimer = 0;
  function mountReceipt(model){
    var el = document.createElement('div');
    el.id = 'pay-receipt-modal'; el.className = 'tk-modal'; el.__t0 = Date.now(); el.__pending = !model;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Receipt');
    el.innerHTML = '<style>#pay-receipt-modal{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-end;justify-content:center;font-family:Montserrat,system-ui,sans-serif}#pay-receipt-modal .tk-scrim{position:absolute;inset:0;background:rgba(5,8,15,.55)}#pay-receipt-modal .tk-sheet{position:relative;width:100%;max-width:440px;max-height:94vh;max-height:94dvh;display:flex;flex-direction:column;background:#e9ecf2;color:#14161b;border-radius:28px 28px 0 0;padding:0 18px calc(14px + env(safe-area-inset-bottom,0px));animation:tkUp .3s ease-out}body.dark-mode #pay-receipt-modal .tk-sheet{background:#1b1c20;color:#f2f2f2}#pay-receipt-modal .tk-grab{text-align:center;padding:10px 0 8px;touch-action:none}#pay-receipt-modal .tk-grab i{display:block;width:38px;height:4px;border-radius:3px;background:#8888;margin:0 auto 8px}#pay-receipt-modal h2{margin:0;font-size:15px;font-weight:700}#pay-receipt-modal .tk-scroll{overflow-y:auto;overflow-x:hidden;min-height:0}#pay-receipt-modal .tk-slot{height:6px;border-radius:4px;background:#000;position:relative;z-index:2;box-shadow:0 2px 5px #0006}#pay-receipt-modal .tk-wrap{margin:-3px 8px 0;padding-bottom:52px;min-height:300px;clip-path:inset(0 -30px -30px)}#pay-receipt-modal .tk{background:#fff;color:#14161b;border-radius:22px;transform:translateY(-105%);transform-origin:50% 100%}#pay-receipt-modal .tk-top,#pay-receipt-modal .tk-bot{padding:18px 22px}#pay-receipt-modal .tk-hd,#pay-receipt-modal .tk-route,#pay-receipt-modal .tk-r,#pay-receipt-modal .tk-foot{display:flex;justify-content:space-between;align-items:center;gap:12px}#pay-receipt-modal .tk-logo:not([style]){visibility:hidden}#pay-receipt-modal .tk-logo{width:100px;height:26px;background:#14161b;-webkit-mask:no-repeat left center/contain;mask:no-repeat left center/contain}#pay-receipt-modal .tk-no,#pay-receipt-modal .tk-end{display:flex;flex-direction:column;min-width:0}#pay-receipt-modal .tk-no,#pay-receipt-modal .tk-end.r{text-align:right}#pay-receipt-modal .tk i{font-style:normal;font-size:10px;color:#9aa0ad}#pay-receipt-modal .tk-route{margin-top:18px;align-items:flex-start}#pay-receipt-modal .tk-end b{font-size:21px}#pay-receipt-modal .tk-end.sm b{font-size:16px}#pay-receipt-modal .tk-end span,#pay-receipt-modal .tk-qr small{font-size:11.5px;color:#9aa0ad}#pay-receipt-modal .tk-sep{margin:0 22px;border-top:1.5px dashed #dfe2e8;position:relative}#pay-receipt-modal .tk-sep:before,#pay-receipt-modal .tk-sep:after{content:\'\';position:absolute;top:-11px;width:20px;height:20px;border-radius:50%;background:#e9ecf2;left:-32px}#pay-receipt-modal .tk-sep:after{left:auto;right:-32px}body.dark-mode #pay-receipt-modal .tk-sep:before,body.dark-mode #pay-receipt-modal .tk-sep:after{background:#1b1c20}#pay-receipt-modal .tk-qr{display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px}#pay-receipt-modal .tk-qr svg{width:164px;height:164px}#pay-receipt-modal .tk-r{font-size:12px;padding:5px 0;color:#9aa0ad}#pay-receipt-modal .tk-r b{color:#14161b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pay-receipt-modal .tk-foot{margin-top:12px;font-size:13px}#pay-receipt-modal .tk-foot b{font-size:22px}#pay-receipt-modal .tk-row2{display:flex;gap:10px}#pay-receipt-modal .tk-b{border:0;flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;font-weight:700;background:#8883;color:inherit}#pay-receipt-modal .tk-fin{width:100%;margin-top:10px;background:#1e90ff;color:#fff}#pay-receipt-modal .tk-btns{opacity:0;pointer-events:none}#pay-receipt-modal .tk-sheet.ready .tk-btns{animation:tkIn .3s 2.55s forwards}#pay-receipt-modal .tk-sheet:not(.ready) .tk-wrap:after{content:\'Preparing your receipt\';display:block;text-align:center;padding-top:110px;font-size:13px;font-weight:700}#pay-receipt-modal .tk-sheet.ready .tk{animation:tkDrop 2.9s linear forwards}#pay-receipt-modal .tk-sheet.ready .tk-stage{animation:tkThud .28s 2.2s ease-out}@keyframes tkUp{from{transform:translateY(100%)}}@keyframes tkIn{to{opacity:1;pointer-events:auto}}@keyframes tkThud{35%{transform:translateY(6px)}70%{transform:translateY(-2px)}}@keyframes tkDrop{0%{transform:translateY(-105%);animation-timing-function:cubic-bezier(.2,.7,.4,1)}18%{transform:translateY(-66%)}22%{transform:translate(-3px,-65%) rotate(-.7deg)}25%{transform:translate(3px,-66%) rotate(.7deg)}28%{transform:translate(-2px,-65%) rotate(-.5deg)}31%{transform:translate(2px,-66%) rotate(.4deg)}34%{transform:translateY(-66%)}39%{transform:translate(-4px,-62%) rotate(-1deg)}42%{transform:translate(4px,-64%) rotate(1deg)}45%{transform:translate(-3px,-58%) rotate(-.6deg)}49%{transform:translateY(-58%);animation-timing-function:cubic-bezier(.4,0,.3,1)}63%{transform:translateY(0)}67%{transform:translateY(3px) rotate(-1.4deg);animation-timing-function:cubic-bezier(.55,0,1,.45)}76%{transform:translateY(42px) rotate(.8deg) scale(1.015,.97);animation-timing-function:ease-out}82%{transform:translateY(25px) rotate(2deg);animation-timing-function:ease-in}88%{transform:translateY(42px) rotate(-1.2deg) scale(1.006,.99);animation-timing-function:ease-out}93%{transform:translateY(36px) rotate(.6deg)}100%{transform:translateY(40px)}}@media (prefers-reduced-motion:reduce){#pay-receipt-modal *{animation:none!important}#pay-receipt-modal .tk,#pay-receipt-modal .tk-sheet.ready .tk{transform:translateY(12px)}#pay-receipt-modal .tk-sheet.ready .tk-btns{opacity:1;pointer-events:auto}}</style>' +
      '<style>#pay-receipt-modal .tk-course{display:flex;gap:12px;align-items:center;margin-top:14px;background:#f5f7fb;border-radius:16px;padding:10px}#pay-receipt-modal .tk-course img,#pay-receipt-modal .tk-cic{width:48px;height:48px;border-radius:13px;object-fit:cover;flex:none}#pay-receipt-modal .tk-cic{display:flex;align-items:center;justify-content:center;background:#eaf4ff;color:#1e90ff}#pay-receipt-modal .tk-course b{display:block;font-size:13.5px;line-height:1.3;color:#14161b}#pay-receipt-modal .tk-course span{font-size:11.5px;color:#9aa0ad}</style>' +
      '<div class="tk-scrim" onclick="payCloseReceipt()"></div>' +
      '<div class="tk-sheet" id="tk-sheet">' +
        '<div class="tk-grab" id="tk-grab"><i></i><h2>Receipt</h2></div>' +
        '<div class="tk-scroll"><div class="tk-stage">' +
          '<div class="tk-slot"></div>' +
          '<div class="tk-wrap">' + (model ? ticketHTML(model) : '') + '</div>' +
        '</div></div>' +
        '<div class="tk-btns"><div class="tk-row2">' +
          '<button class="tk-b" onclick="payPrintReceipt()">' + ico('down', 17, 2) + ' Save</button>' +
          '<button class="tk-b" onclick="payShareReceipt()">' + ico('share', 17, 2) + ' Share</button></div>' +
          '<button class="tk-b tk-fin" onclick="payReceiptFinish()">' + esc(model && model.cta ? model.cta : 'Finish') + '</button></div>' +
      '</div>';
    // buzz at the moment the ticket lands (76% of the 2.9s drop)
    el.addEventListener('animationstart', function(e){ if (e.animationName === 'tkDrop') setTimeout(function(){ if (el.isConnected && window.haptic) window.haptic(35); }, 2200); });
    document.body.appendChild(el);
    if (model) payPlayPrint();
    tkSwipe(el);
    if (typeof pushModalBackHandler === 'function') { el.__back = true; pushModalBackHandler(function(fromPop){ payCloseReceipt(true, fromPop); }); }
  }
  // Called the moment a payment goes through: the sheet opens straight away on "Preparing your receipt"
  // (like the ticket in the reference video) while the payment is confirmed on the server.
  window.payPendingReceipt = function(){ payCloseReceipt(true); finishFn = null; mountReceipt(null); };
  window.payOpenReceipt = function(id){
    var rec = S.history.filter(function(h){ return h.id === id; })[0];
    if (!rec) return;
    finishFn = null;
    currentModel = receiptModel(rec);
    var el = document.getElementById('pay-receipt-modal');
    if (el && el.__pending) {
      // the sheet is already up and preparing: drop the ticket in and let it rise
      el.__pending = false;
      el.querySelector('.tk-wrap').innerHTML = ticketHTML(currentModel);
      var sheet = el.querySelector('#tk-sheet'); clearTimeout(prepTimer);
      var wait = reduceMotion() ? 0 : Math.max(400, 650 - (Date.now() - el.__t0));
      prepTimer = setTimeout(function(){ sheet.classList.add('ready'); }, wait);
      return;
    }
    payCloseReceipt(true);
    mountReceipt(currentModel);
  };
  window.payCloseReceipt = function(silent, fromPop){
    var el = document.getElementById('pay-receipt-modal');
    if (!el) return;
    clearTimeout(prepTimer);
    var had = el.__back;
    el.remove();
    if (had && !silent && typeof popModalBackHandler === 'function') popModalBackHandler(false);
  };
  // The blue button: "Finish", or for a course "Start the course"
  var finishFn = null;
  window.payReceiptFinish = function(){ var f = finishFn; finishFn = null; payCloseReceipt(); if (typeof f === 'function') { try { setTimeout(f, 320); } catch (e) {} } };
  // ---- Course receipts: the same ticket, for a course bought with Paystack ----
  // info: { title, by, img, amount, currency, reference, method, at, onStart }
  function courseModel(info){
    var d = new Date(info.at || Date.now()), cur = String(info.currency || 'GHS').toUpperCase();
    var sym = cur === 'GHS' ? 'GH' + CEDI : cur + ' ';
    var amt = Number(info.amount || 0), ref = String(info.reference || '');
    var no = 0; for (var i = 0; i < ref.length; i++) no = (no * 31 + ref.charCodeAt(i)) % 9973;
    var whole = amt % 1 ? amt.toFixed(2) : String(Math.round(amt));
    return { no: String(no).padStart(4, '0'), status: 'Paid',
      left: { big: sym + (cur === 'GHS' ? ' ' : '') + whole, a: info.label || 'Course bought', b: dayShort(d) + ' ' + d.getFullYear() },
      right: { big: prettyMethod(info.method) || 'Paid', a: 'Payment', b: timeOf(d) },
      course: { title: info.title || 'Course', by: info.by || '', img: info.img || '' },
      rows: [[info.label === 'Space joined' ? 'Space' : 'Course', info.title || 'Course']].concat(info.by ? [['By', info.by]] : []).concat(ref ? [['Reference', ref]] : []).concat([['Access', 'Lifetime']]),
      screenRows: (ref ? [['Reference', ref]] : []).concat([['Access', 'Lifetime']]),
      foot: ['Total paid', sym + amt.toFixed(2)], ref: qrCaption({ id: ref }, ref),
      qr: receiptLink({ id: ref || 'course' }), file: 'stitch-course-receipt-' + String(no).padStart(4, '0'),
      cta: info.onStart ? 'Start the course' : 'Finish' };
  }
  // Call the moment the course payment goes through: the sheet opens on "Preparing your receipt"
  window.payCoursePending = function(){ payCloseReceipt(true); finishFn = null; mountReceipt(null); };
  window.payShowCourseReceipt = function(info){
    currentModel = courseModel(info || {}); finishFn = (info && info.onStart) || null;
    var el = document.getElementById('pay-receipt-modal');
    if (el && el.__pending) {
      el.__pending = false;
      el.querySelector('.tk-wrap').innerHTML = ticketHTML(currentModel);
      var fin = el.querySelector('.tk-fin'); if (fin) fin.textContent = currentModel.cta;
      var sheet = el.querySelector('#tk-sheet'); clearTimeout(prepTimer);
      var wait = reduceMotion() ? 0 : Math.max(400, 650 - (Date.now() - el.__t0));
      prepTimer = setTimeout(function(){ sheet.classList.add('ready'); }, wait);
      return;
    }
    payCloseReceipt(true);
    mountReceipt(currentModel);
  };
  // Drag the top of the sheet down to dismiss it
  function tkSwipe(el){
    var sheet = el.querySelector('#tk-sheet'), grab = el.querySelector('#tk-grab'), y0 = 0, dy = 0, on = false;
    grab.addEventListener('touchstart', function(e){ on = true; dy = 0; y0 = e.touches[0].clientY; sheet.style.animation = 'none'; sheet.style.transition = 'none'; }, { passive: true });
    grab.addEventListener('touchmove', function(e){ if (!on) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    function end(){ if (!on) return; on = false; if (dy > 90) { payCloseReceipt(); return; } sheet.style.transition = 'transform .25s cubic-bezier(.2,.9,.25,1)'; sheet.style.transform = ''; }
    grab.addEventListener('touchend', end); grab.addEventListener('touchcancel', end);
  }
  // "Preparing your receipt", then the ticket rises in (also replayed on demand)
  window.payPlayPrint = function(){
    var sheet = document.getElementById('tk-sheet');
    if (!sheet) return;
    clearTimeout(prepTimer);
    sheet.classList.remove('ready'); void sheet.offsetWidth;
    prepTimer = setTimeout(function(){ sheet.classList.add('ready'); }, reduceMotion() ? 0 : 650);
  };

  // The PNG print out is drawn on a canvas from the same model and the same layout as the ticket on screen
  function receiptCanvas(m, logo){
    var K = 3, TW = 360, PAD = 24, W = TW + PAD * 2, X = PAD;
    var TOP = 148, QRH = 243, BOT = 16 + m.rows.length * 27 + 14 + 28 + 20, TH = TOP + QRH + BOT, H = TH + PAD * 2;
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W * K; c.height = H * K; x.scale(K, K);
    // transparent background: the ticket sits on nothing, so the side notches below are true cut-outs
        x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 8;
    x.fillStyle = '#ffffff'; rr(x, X, PAD, TW, TH, 22); x.fill(); x.restore();
    function fit(t, w){ t = String(t); if (x.measureText(t).width <= w) return t; while (t.length > 1 && x.measureText(t + '\u2026').width > w) t = t.slice(0, -1); return t + '\u2026'; }
    function txt(t, px, py, font, color, align, w){ x.font = font; x.fillStyle = color; x.textAlign = align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(w ? fit(t, w) : t, px, py); }
    function sep(sy){
      x.save(); x.strokeStyle = T_LINE; x.lineWidth = 1.5; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(X + 22, sy); x.lineTo(X + TW - 22, sy); x.stroke(); x.restore();
      x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.arc(X, sy, 10, 0, 7); x.fill(); x.beginPath(); x.arc(X + TW, sy, 10, 0, 7); x.fill(); x.restore();
    }
    var y = PAD;
    // header: logo left, receipt number right
    if (logo) { var lh = 26, lw = lh * logo.width / logo.height; var tc = document.createElement('canvas'); tc.width = Math.round(lw * K); tc.height = lh * K; var tx = tc.getContext('2d'); tx.drawImage(logo, 0, 0, tc.width, tc.height); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = T_INK; tx.fillRect(0, 0, tc.width, tc.height); x.drawImage(tc, X + 22, y + 20, lw, lh); }
    txt('Receipt', X + TW - 22, y + 29, '500 10px ' + SANS, T_MUTE, 'right');
    txt('#' + m.no, X + TW - 22, y + 45, '700 15px ' + SANS, T_INK, 'right');
    // route row
    var ry = y + 66, colW = (TW - 44 - 16) / 2, mid = X + TW / 2;
    txt(m.left.big, X + 22, ry + 20, '700 21px ' + SANS, T_INK, 'left', colW);
    txt(m.left.a, X + 22, ry + 38, '500 11.5px ' + SANS, T_MUTE, 'left', colW);
    txt(m.left.b, X + 22, ry + 54, '500 11.5px ' + SANS, T_MUTE, 'left', colW);
    txt(m.right.big, X + TW - 22, ry + 20, '700 ' + (m.right.big.length > 12 ? 16 : 21) + 'px ' + SANS, T_INK, 'right', colW);
    txt(m.right.a, X + TW - 22, ry + 38, '500 11.5px ' + SANS, T_MUTE, 'right', colW);
    txt(m.right.b, X + TW - 22, ry + 54, '500 11.5px ' + SANS, T_MUTE, 'right', colW);
    // divider, QR
    y = PAD + TOP; sep(y);
    qrCanvas(x, m.qr, X + (TW - 176) / 2, y + 24, 176, T_INK);
    txt(m.ref, mid, y + 24 + 176 + 12 + 10, '500 10.5px ' + SANS, T_MUTE, 'center', TW - 44);
    // divider, details, total
    y = PAD + TOP + QRH; sep(y);
    var by = y + 16;
    m.rows.forEach(function(r){
      txt(r[0], X + 22, by + 17, '500 12px ' + SANS, T_MUTE, 'left');
      x.font = '600 12px ' + SANS; var lw2 = x.measureText(r[0]).width;
      txt(r[1], X + TW - 22, by + 17, '600 12px ' + SANS, T_INK, 'right', TW - 44 - lw2 - 14);
      by += 27;
    });
    by += 14;
    txt(m.foot[0], X + 22, by + 20, '500 13px ' + SANS, T_INK, 'left', 150);
    x.font = '700 22px ' + SANS; var fw = Math.min(x.measureText(m.foot[1]).width, TW - 44 - 164);
    txt(m.foot[1], X + TW - 22, by + 22, '700 22px ' + SANS, T_INK, 'right', fw + 1);
    return c;
  }
  async function receiptBlob(){ await loadFonts(); var logo = await logoImage(); return new Promise(function(res){ receiptCanvas(currentModel, logo).toBlob(res, 'image/png'); }); }
  function savePng(blob, name){
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }
  // Phones and the native app can't write straight to the gallery from a web page, so there the
  // share sheet ("Save Image") is the way to put the receipt in Photos. Desktop browsers just download.
  function isPhoneOrApp(){
    var native = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    var ua = navigator.userAgent || '';
    return native || /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  window.payDownloadReceipt = async function(){
    if (!currentModel) return;
    var blob = await receiptBlob();
    savePng(blob, currentModel.file);
  };
  var printing = false;
  window.payPrintReceipt = async function(){
    if (!currentModel || printing) return;
    printing = true;
    try {
      var blob = await receiptBlob();
      var file = new File([blob], currentModel.file + '.png', { type: 'image/png' });
      if (isPhoneOrApp() && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Stittch receipt' }); } catch (e) { if (!e || e.name !== 'AbortError') savePng(blob, currentModel.file); }
      } else savePng(blob, currentModel.file);
    } catch (e) { /* ignore */ }
    printing = false;
  };
  window.payShareReceipt = async function(){
    if (!currentModel) return;
    try {
      var blob = await receiptBlob();
      var file = new File([blob], currentModel.file + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Stittch receipt' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    window.payDownloadReceipt();
  };

  // Settings rows
  window.payTokensLabel = function(){ return S.loaded && !S.missing ? num(S.balance) + ' tokens' : ''; };
  window.payCouponsLabel = function(){ if (!(S.loaded && !S.missing)) return ''; var n = S.coupons.length; return n + ' coupon' + (n === 1 ? '' : 's'); };
})();
