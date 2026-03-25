/* ═══════════════════════════════════════════════════════
   BELIMAA · Shared JavaScript
═══════════════════════════════════════════════════════ */

// ── API CONFIG ──
var BELIMAA_API = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? 'http://localhost:3000/api' : '/api';

// ── PROGRESS BAR ──
window.addEventListener('scroll', function(){
  var st = document.documentElement.scrollTop || document.body.scrollTop;
  var sh = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  var p = document.getElementById('prog');
  if(p && sh > 0) p.style.width = (st/sh*100)+'%';
}, {passive:true});

// ── MOBILE MENU ──
var menuOpen = false;
function toggleMenu(){
  menuOpen = !menuOpen;
  var nl = document.querySelector('.nlinks');
  if(!nl) return;
  nl.style.cssText = menuOpen
    ? 'display:flex;flex-direction:column;position:fixed;top:70px;left:0;right:0;background:rgba(255,255,255,.98);padding:22px 6%;gap:18px;border-bottom:1px solid rgba(47,93,170,.2);z-index:499;backdrop-filter:blur(24px);box-shadow:0 8px 32px rgba(47,93,170,.14)'
    : '';
}

// ── TOAST ──
var _toastTimer = null;
function showToast(msg, type){
  var t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.className = 'toast' + (type === 'error' ? ' error' : '');
  t.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 3000);
}

// ── AUTH STATE ──
function getUser(){
  try { return JSON.parse(localStorage.getItem('belimaa_user')); } catch(e){ return null; }
}
function getToken(){
  return localStorage.getItem('belimaa_token');
}
function setAuth(token, user){
  if(token){
    localStorage.setItem('belimaa_token', token);
    localStorage.setItem('belimaa_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('belimaa_token');
    localStorage.removeItem('belimaa_user');
  }
  updateNavAuth();
}
function logout(){
  setAuth(null, null);
  showToast('Logged out successfully');
  setTimeout(function(){ window.location.href = 'index.html'; }, 800);
}
function updateNavAuth(){
  var loginBtn = document.getElementById('nav-login-btn');
  var logoutBtn = document.getElementById('nav-logout-btn');
  var user = getUser();
  if(user){
    if(loginBtn) loginBtn.style.display = 'none';
    if(logoutBtn){ logoutBtn.style.display = 'inline-block'; logoutBtn.textContent = 'Logout (' + user.name.split(' ')[0] + ')'; }
  } else {
    if(loginBtn) loginBtn.style.display = 'inline-block';
    if(logoutBtn) logoutBtn.style.display = 'none';
  }
}

// ── TOGGLE PASSWORD ──
function togglePass(id, btn){
  var i = document.getElementById(id);
  if(!i) return;
  i.type = i.type === 'password' ? 'text' : 'password';
  btn.textContent = i.type === 'text' ? '\u{1F648}' : '\u{1F441}';
}

// ── PASSWORD STRENGTH ──
function updateStrength(v){
  var f = document.getElementById('pass-strength-fill');
  var l = document.getElementById('pass-strength-label');
  if(!f) return;
  var s = 0;
  if(v.length >= 8) s++;
  if(/[A-Z]/.test(v)) s++;
  if(/[0-9]/.test(v)) s++;
  if(/[^A-Za-z0-9]/.test(v)) s++;
  var L = [
    {p:'0%',c:'transparent',t:''},
    {p:'25%',c:'#e53e3e',t:'Weak'},
    {p:'50%',c:'#dd6b20',t:'Fair'},
    {p:'75%',c:'#d69e2e',t:'Good'},
    {p:'100%',c:'#217637',t:'Strong ✓'}
  ];
  var x = L[s] || L[0];
  f.style.width = x.p; f.style.background = x.c;
  if(l){ l.textContent = x.t; l.style.color = x.c; }
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', function(){ updateNavAuth(); });
