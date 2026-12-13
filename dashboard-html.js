// Auto-generated from public/dashboard.html - DO NOT EDIT DIRECTLY
export const DASHBOARD_HTML = `<!doctype html>
<!-- build: 20261213232839 -->
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Discord</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 127 96'%3E%3Cpath fill='%235865f2' d='M107.7 8A105 105 0 0 0 81.7 0a74 74 0 0 0-3.4 6.9 97 97 0 0 0-29.4 0A74 74 0 0 0 45.4 0a105 105 0 0 0-26 8C3 40-2 71 1 101a106 106 0 0 0 32 16 78 78 0 0 0 6.8-11 68 68 0 0 1-10.7-5.2l2.6-2a75 75 0 0 0 64.6 0l2.6 2a68 68 0 0 1-10.7 5.2 78 78 0 0 0 6.8 11 106 106 0 0 0 32-16c4-35-6-66-20-93zM42 78c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13zm43 0c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13z'/%3E%3C/svg%3E" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,300..900;1,6..12,300..900&display=swap" rel="stylesheet">
<style>
  :root {
    --rail: #1e1f22;
    --sidebar: #2b2d31;
    --sidebar-2: #232428;
    --chat: #313338;
    --chat-hover: #2e3035;
    --input: #383a40;
    --input-2: #1e1f22;
    --line: #3f4147;
    --text: #dbdee1;
    --strong: #f2f3f5;
    --muted: #949ba4;
    --muted-2: #6d6f78;
    --brand: #5865f2;
    --brand-hover: #4752c4;
    --green: #23a55a;
    --red: #f23f43;
    --yellow: #f0b232;
    --link: #00a8fc;
    --radius: 8px;
    --font: "Nunito Sans", "gg sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    --mono: ui-monospace, "Cascadia Mono", "SF Mono", Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: var(--chat);
    color: var(--text);
    font: 15px/1.375 var(--font);
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
  button, input, textarea, select { font: inherit; color: inherit; }
  button { cursor: pointer; border: 0; background: none; }
  a { color: var(--link); text-decoration: none; }
  a:hover { text-decoration: underline; }
  img { -webkit-user-drag: none; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { background: #1a1b1e; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #141517; }
  ::-webkit-scrollbar-track { background: transparent; }

  /* ---------------- login ---------------- */
  #gate {
    position: fixed; inset: 0; z-index: 200; display: grid; place-items: center;
    background: radial-gradient(60% 60% at 50% 30%, #3b3f5c 0%, #202225 65%);
  }
  #gate .box {
    width: min(440px, 92vw); background: #313338; border-radius: 8px; padding: 28px;
    box-shadow: 0 8px 30px rgba(0,0,0,.5);
  }
  #gate h1 { margin: 0 0 6px; font-size: 22px; color: var(--strong); text-align: center; }
  #gate p { margin: 0 0 20px; color: var(--muted); font-size: 14px; text-align: center; }
  #gate label { display: block; font-size: 11px; font-weight: 700; letter-spacing: .02em; color: var(--muted); text-transform: uppercase; margin-bottom: 8px; }
  #gate input {
    width: 100%; padding: 10px 11px; border-radius: 3px; border: 0; background: var(--input-2);
    margin-bottom: 16px; outline: none;
  }
  #gate input:focus { box-shadow: 0 0 0 2px var(--brand); }
  #gate button {
    width: 100%; padding: 11px; border-radius: 3px; background: var(--brand); color: #fff; font-weight: 600;
  }
  #gate button:hover { background: var(--brand-hover); }
  #gate .err { color: var(--red); font-size: 13px; min-height: 18px; margin-top: 10px; text-align: center; }

  /* ---------------- shell ---------------- */
  .app { display: flex; height: 100vh; }
  .app.hidden { display: none; }

  /* rail */
  .rail {
    width: 72px; flex: 0 0 72px; background: var(--rail); display: flex; flex-direction: column;
    align-items: center; padding: 12px 0; gap: 8px; overflow-y: auto; overflow-x: hidden;
  }
  .rail::-webkit-scrollbar { width: 0; }
  .rail .sep { width: 32px; height: 2px; border-radius: 1px; background: #35373c; margin: 2px 0; flex: none; }
  .rail .g {
    position: relative; width: 48px; height: 48px; flex: none; border-radius: 50%;
    background: var(--sidebar); display: grid; place-items: center; overflow: hidden;
    transition: border-radius .15s, background .15s; font-weight: 600; color: var(--strong);
  }
  .rail .g img { width: 100%; height: 100%; object-fit: cover; }
  .rail .g:hover, .rail .g.active { border-radius: 16px; }
  .rail .g.home { background: var(--brand); }
  .rail .g.home:hover { background: var(--brand-hover); }
  .rail .g .pill {
    position: absolute; left: -12px; width: 8px; border-radius: 0 4px 4px 0; background: #fff;
    height: 0; transition: height .15s;
  }
  .rail .g:hover .pill { height: 20px; }
  .rail .g.active .pill { height: 40px; }
  .rail .g .badge {
    position: absolute; right: -2px; bottom: -2px; min-width: 18px; height: 18px; padding: 0 5px;
    border-radius: 9px; background: var(--red); color: #fff; font-size: 11px; font-weight: 700;
    display: grid; place-items: center; border: 3px solid var(--rail); box-sizing: content-box;
  }

  /* sidebar */
  .sidebar { width: 240px; flex: 0 0 240px; background: var(--sidebar); display: flex; flex-direction: column; min-height: 0; }
  .guildhead {
    height: 48px; flex: none; padding: 0 16px; display: flex; align-items: center; gap: 8px;
    border-bottom: 1px solid rgba(0,0,0,.2); box-shadow: 0 1px 0 rgba(0,0,0,.1);
    font-weight: 600; color: var(--strong); cursor: pointer; position: relative;
  }
  .guildhead:hover { background: #35373c; }
  .guildhead .nm { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .guildhead .chev { color: var(--muted); flex: none; }
  .chanlist { flex: 1; overflow-y: auto; padding: 8px 0 16px; }
  .cat {
    display: flex; align-items: center; gap: 2px; padding: 12px 8px 4px 10px; margin-top: 4px;
    color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .02em; text-transform: uppercase;
    cursor: pointer; user-select: none;
  }
  .cat:hover { color: var(--strong); }
  .cat .arrow { transition: transform .12s; width: 12px; }
  .cat.collapsed .arrow { transform: rotate(-90deg); }
  .ch {
    display: flex; align-items: center; gap: 6px; margin: 1px 8px; padding: 6px 8px;
    border-radius: 4px; color: var(--muted); font-size: 15px; font-weight: 500;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
  }
  .ch svg { flex: none; color: var(--muted-2); }
  .ch:hover { background: #35373c; color: var(--text); }
  .ch.active { background: #404249; color: #fff; }
  .ch.active svg { color: #fff; }
  .ch .nm { overflow: hidden; text-overflow: ellipsis; }
  .ch.voice { cursor: default; opacity: .75; }
  .ch.voice:hover { background: transparent; color: var(--muted); }
  .me {
    height: 52px; flex: none; background: var(--sidebar-2); display: flex; align-items: center; gap: 8px; padding: 0 8px;
  }
  .me .av { width: 32px; height: 32px; border-radius: 50%; background: #5865f2; overflow: hidden; position: relative; flex: none; }
  .me .av img { width: 100%; height: 100%; object-fit: cover; }
  .me .who { flex: 1; min-width: 0; line-height: 1.15; }
  .me .who b { display: block; font-size: 13px; color: var(--strong); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .me .who span { font-size: 11px; color: var(--muted); }
  .iconbtn {
    width: 32px; height: 32px; border-radius: 4px; display: grid; place-items: center; color: #b5bac1;
  }
  .iconbtn:hover { background: #35373c; color: var(--strong); }
  .iconbtn.on { background: #35373c; color: var(--strong); }

  /* main */
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--chat); position: relative; }
  .topbar {
    height: 48px; flex: none; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 16px;
    border-bottom: 1px solid rgba(0,0,0,.2); box-shadow: 0 1px 0 rgba(0,0,0,.08); z-index: 2;
  }
  .topbar .hash { color: var(--muted-2); flex: none; }
  .topbar h2 { margin: 0; font-size: 16px; font-weight: 600; color: var(--strong); white-space: nowrap; }
  .topbar .topic {
    flex: 1; margin-left: 8px; padding-left: 12px; border-left: 1px solid var(--line);
    color: var(--muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .topbar .tools { display: flex; gap: 2px; }

  .scroller { flex: 1; overflow-y: auto; overflow-x: hidden; min-height: 0; }
  .welcome { padding: 28px 20px 8px; }
  .welcome .circle {
    width: 68px; height: 68px; border-radius: 50%; background: #41434a; display: grid; place-items: center; margin-bottom: 14px;
  }
  .welcome h1 { margin: 0 0 6px; font-size: 30px; color: var(--strong); }
  .welcome p { margin: 0; color: var(--muted); }

  .msgs { padding-bottom: 12px; }
  .divider { position: relative; margin: 18px 0; border-top: 1px solid var(--line); }
  .divider span {
    position: absolute; left: 50%; top: -9px; transform: translateX(-50%); background: var(--chat);
    padding: 0 8px; color: var(--muted); font-size: 11px; font-weight: 700;
  }
  .msg {
    position: relative; display: flex; gap: 16px; padding: 2px 48px 2px 16px; margin-top: 16px;
  }
  .msg.grouped { margin-top: 0; }
  .msg:hover { background: var(--chat-hover); }
  .msg .avatar { width: 40px; height: 40px; border-radius: 50%; flex: none; background: #5865f2; overflow: hidden; margin-top: 2px; }
  .msg .avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .msg.grouped .avatar { visibility: hidden; height: 0; width: 40px; margin: 0; }
  .msg .body { min-width: 0; flex: 1; }
  .msg .meta { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .msg .name { font-weight: 500; color: var(--strong); font-size: 15px; }
  .msg .name:hover { text-decoration: underline; cursor: pointer; }
  .msg .bot {
    background: var(--brand); color: #fff; font-size: 10px; font-weight: 600; border-radius: 3px;
    padding: 1px 4px; display: inline-flex; align-items: center; gap: 3px; position: relative; top: -1px;
  }
  .msg .time { color: var(--muted-2); font-size: 12px; }
  .msg.grouped .meta { display: none; }
  .msg .stamp { display: none; }
  .msg.grouped .stamp {
    display: none; position: absolute; left: 2px; width: 58px; text-align: right; padding-right: 4px;
    color: var(--muted-2); font-size: 10.5px; top: 4px; white-space: nowrap;
  }
  .msg.grouped:hover .stamp { display: block; }
  .msg .content { font-size: 15px; color: var(--text); white-space: pre-wrap; word-wrap: break-word; }
  .msg .content .mention { background: rgba(88,101,242,.3); color: #dee0fc; border-radius: 3px; padding: 0 2px; font-weight: 500; }
  .msg .content .mention:hover { background: var(--brand); color: #fff; }
  .msg .content code.inline { background: #1e1f22; padding: 1px 3px; border-radius: 3px; font-family: var(--mono); font-size: 13px; }
  .msg .content pre {
    background: #2b2d31; border: 1px solid #1e1f22; border-radius: 4px; padding: 8px 10px; margin: 6px 0;
    overflow-x: auto; font-family: var(--mono); font-size: 13px; white-space: pre; max-width: 100%;
  }
  .embed pre {
    background: #1e1f22; border-radius: 4px; padding: 8px 10px; margin: 6px 0; max-width: 100%;
    overflow-x: auto; font-family: var(--mono); font-size: 12px; white-space: pre;
  }
  .embed .ed { overflow-wrap: anywhere; }
  .msg .content blockquote { margin: 2px 0; padding-left: 12px; border-left: 4px solid #4e5058; color: var(--text); }
  .msg .content .spoiler { background: #202225; color: transparent; border-radius: 4px; cursor: pointer; }
  .msg .content .spoiler.open { background: #3f4147; color: inherit; }

  .att { margin-top: 6px; display: flex; flex-direction: column; gap: 6px; }
  .att img, .att video {
    max-width: min(480px, 100%); max-height: 360px; border-radius: 4px; display: block; background: #000;
  }
  .att audio { width: min(420px, 100%); }
  .filecard {
    display: inline-flex; align-items: center; gap: 10px; width: min(420px, 100%);
    border: 1px solid #232428; background: #2b2d31; border-radius: 5px; padding: 10px 12px;
  }
  .filecard .ic { width: 30px; height: 38px; border-radius: 3px; background: var(--brand); flex: none;
    display: grid; place-items: center; color: #fff; font-size: 10px; font-weight: 700; }
  .filecard .fn { font-size: 14px; color: var(--link); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .filecard .fs { font-size: 11px; color: var(--muted); }

  .embed {
    margin-top: 6px; max-width: 520px; background: #2b2d31; border-left: 4px solid var(--brand);
    border-radius: 4px; padding: 10px 14px; display: flex; flex-direction: column; gap: 6px;
  }
  .embed .et { font-weight: 600; color: var(--strong); font-size: 15px; }
  .embed .ed { font-size: 14px; color: var(--text); white-space: pre-wrap; }
  .embed .ef { font-size: 13px; }
  .embed .ef b { color: var(--strong); display: block; }
  .embed .efoot { font-size: 12px; color: var(--muted); }
  .embed img { max-width: 100%; border-radius: 4px; margin-top: 4px; }

  .v2box {
    margin-top: 6px; max-width: 560px; background: #2b2d31; border-left: 4px solid var(--brand);
    border-radius: 8px; padding: 12px 16px; display: flex; flex-direction: column; gap: 8px;
  }
  .v2box .v2t { font-size: 14px; color: var(--text); white-space: pre-wrap; }
  .v2box .v2t strong { color: var(--strong); }
  .v2box img { max-width: 100%; border-radius: 6px; }

  .replies {
    display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted);
    margin-bottom: 2px; position: relative; padding-left: 0;
  }
  .replies .line { width: 32px; height: 12px; border: 1px solid #4e5058; border-right: 0; border-bottom: 0;
    border-radius: 6px 0 0 0; margin-left: -34px; margin-right: 0; }
  .replies img { width: 16px; height: 16px; border-radius: 50%; }
  .replies b { color: var(--text); font-weight: 500; }

  .reactions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
  .reaction {
    display: inline-flex; align-items: center; gap: 5px; padding: 1px 7px; min-height: 24px;
    border-radius: 8px; background: #2b2d31; border: 1px solid transparent; font-size: 13px; color: var(--muted);
  }
  .reaction:hover { border-color: #4e5058; }
  .reaction.me { background: rgba(88,101,242,.25); border-color: var(--brand); color: #dee0fc; }
  .reaction img { width: 16px; height: 16px; }
  .reaction .cnt { font-size: 12px; font-weight: 600; }

  .actions {
    position: absolute; top: -16px; right: 20px; display: none; gap: 0;
    background: var(--sidebar); border: 1px solid #232428; border-radius: 4px; overflow: hidden;
    box-shadow: 0 2px 6px rgba(0,0,0,.3); z-index: 3;
  }
  .msg:hover .actions { display: flex; }
  .actions button { width: 32px; height: 30px; display: grid; place-items: center; color: #b5bac1; }
  .actions button:hover { background: #35373c; color: var(--strong); }
  .actions button.danger:hover { background: #a12d2f; color: #fff; }

  .jump {
    position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
    background: var(--brand); color: #fff; font-size: 13px; font-weight: 600; padding: 7px 14px;
    border-radius: 20px; box-shadow: 0 2px 8px rgba(0,0,0,.4); display: none; z-index: 5;
  }
  .jump.show { display: block; }

  /* composer */
  .composer { padding: 0 16px 22px; flex: none; }
  .cwrap { background: var(--input); border-radius: 8px; }
  .replybar {
    display: none; align-items: center; gap: 8px; padding: 8px 14px 0; font-size: 13px; color: var(--muted);
  }
  .replybar.show { display: flex; }
  .replybar b { color: var(--strong); }
  .replybar button { margin-left: auto; color: var(--muted); }
  .replybar button:hover { color: var(--strong); }
  .attprev { display: none; gap: 8px; flex-wrap: wrap; padding: 10px 14px 0; }
  .attprev.show { display: flex; }
  .attprev .chip {
    position: relative; display: flex; align-items: center; gap: 8px; background: #2b2d31;
    border: 1px solid #232428; border-radius: 6px; padding: 6px 8px; max-width: 240px;
  }
  .attprev .chip img { width: 44px; height: 44px; object-fit: cover; border-radius: 4px; }
  .attprev .chip .fi { width: 36px; height: 44px; border-radius: 4px; background: var(--brand); display: grid; place-items: center; font-size: 9px; font-weight: 700; color: #fff; }
  .attprev .chip .n { font-size: 12px; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .attprev .chip .x { position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; border-radius: 50%; background: #1e1f22; color: #b5bac1; display: grid; place-items: center; font-size: 12px; }
  .composer .row { display: flex; align-items: flex-end; gap: 0; padding: 0 10px; }
  .composer textarea {
    flex: 1; resize: none; border: 0; outline: none; background: transparent; color: var(--text);
    padding: 11px 8px; max-height: 50vh; min-height: 44px; line-height: 1.375; font-size: 15px;
  }
  .composer textarea::placeholder { color: var(--muted-2); }
  .composer .send {
    display: none; width: 32px; height: 32px; border-radius: 6px; background: var(--brand); color: #fff;
    place-items: center; margin: 6px 0; flex: none;
  }
  .composer .send.show { display: grid; }
  .composer .send:hover { background: var(--brand-hover); }
  .composer .plus, .composer .emoji { width: 40px; height: 44px; display: grid; place-items: center; color: #b5bac1; flex: none; border-radius: 4px; }
  .composer .plus:hover, .composer .emoji:hover { color: var(--strong); }
  .hint { padding: 0 16px 6px; color: var(--muted-2); font-size: 12px; text-align: right; }
  .drag {
    position: absolute; inset: 0; background: rgba(88,101,242,.18); border: 2px dashed var(--brand);
    display: none; place-items: center; z-index: 20; pointer-events: none; border-radius: 4px;
  }
  .drag.on { display: grid; }
  .drag div { background: var(--brand); color: #fff; padding: 14px 20px; border-radius: 8px; font-weight: 600; }

  /* members */
  .members { width: 240px; flex: 0 0 240px; background: var(--sidebar); overflow-y: auto; padding: 16px 8px; }
  .members.hidden { display: none; }
  .mgroup { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .02em; text-transform: uppercase; padding: 12px 8px 4px; }
  .member { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 4px; cursor: pointer; }
  .member:hover { background: #35373c; }
  .member .av { width: 32px; height: 32px; border-radius: 50%; background: #5865f2; overflow: hidden; flex: none; }
  .member .av img { width: 100%; height: 100%; object-fit: cover; }
  .member .info { min-width: 0; }
  .member .nm { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text); }
  .member .sub { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .member .tagbot { background: var(--brand); color: #fff; font-size: 9px; padding: 1px 3px; border-radius: 3px; margin-left: 4px; vertical-align: 1px; }
  .members .empty { color: var(--muted); font-size: 13px; padding: 10px; }

  /* home */
  .home { padding: 28px; overflow-y: auto; flex: 1; }
  .home h1 { margin: 0 0 4px; font-size: 24px; color: var(--strong); }
  .home .sub { color: var(--muted); margin-bottom: 22px; font-size: 14px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
  .gcard { background: var(--sidebar); border-radius: 10px; padding: 14px; display: flex; gap: 12px; }
  .gcard .gi { width: 52px; height: 52px; border-radius: 14px; background: #1e1f22; overflow: hidden; flex: none; display: grid; place-items: center; font-weight: 700; color: #fff; }
  .gcard .gi img { width: 100%; height: 100%; object-fit: cover; }
  .gcard .gt { min-width: 0; flex: 1; }
  .gcard .gt b { display: block; color: var(--strong); font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gcard .gt span { color: var(--muted); font-size: 12px; }
  .gcard .acts { display: flex; gap: 6px; margin-top: 10px; }
  .btn {
    background: var(--brand); color: #fff; font-size: 13px; font-weight: 600; padding: 7px 12px; border-radius: 4px;
  }
  .btn:hover { background: var(--brand-hover); }
  .btn.ghost { background: #4e5058; }
  .btn.ghost:hover { background: #5d6069; }

  /* tokens */
  .tpage { padding: 0; }
  .tpage h1 { margin: 0 0 4px; font-size: 24px; color: var(--strong); }
  .tpage .sub { color: var(--muted); margin-bottom: 18px; font-size: 14px; }
  .tsum { display: flex; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; align-items: stretch; }
  .tcard { background: var(--sidebar); border-radius: 10px; padding: 10px 16px; min-width: 110px; }
  .tcard .k { color: var(--muted); font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; }
  .tcard .v { font-size: 20px; font-weight: 700; color: var(--strong); margin-top: 2px; }
  .tlist { background: var(--sidebar); border-radius: 10px; overflow: hidden; }
  .trow { display: flex; gap: 12px; padding: 11px 14px; align-items: flex-start; border-bottom: 1px solid #232428; cursor: pointer; }
  .trow:last-of-type { border-bottom: 0; }
  .trow:hover { background: #35373c; }
  .trow .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--muted-2); flex: none; margin-top: 11px; }
  .dot.valid { background: var(--green); box-shadow: 0 0 6px rgba(35, 165, 90, .7); }
  .dot.invalid { background: var(--red); box-shadow: 0 0 6px rgba(242, 63, 67, .6); }
  .trow .tav { width: 32px; height: 32px; border-radius: 50%; background: #5865f2; object-fit: cover; flex: none; }
  .tmain { flex: 1; min-width: 0; }
  .tline1 { display: flex; align-items: center; gap: 10px; }
  .tline1 .tn { min-width: 0; flex: 1; }
  .tline1 .tn b { display: block; color: var(--strong); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tline1 .tn span { color: var(--muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
  .tstat { font-size: 12px; font-weight: 600; flex: none; }
  .tstat.valid { color: var(--green); }
  .tstat.invalid { color: var(--red); }
  .tstat.banned { color: var(--orange); }
  .trow.banned { opacity: 0.6; background: #3a2f1a; }
  .trow.banned:hover { background: #453822; }
  .dot.banned { background: var(--orange); }
  .tfilters { display: flex; gap: 6px; margin: 12px 0; flex-wrap: wrap; }
  .tfilter { font-size: 12px; padding: 6px 12px; border-radius: 4px; background: #26282d; color: var(--muted); border: 1px solid #2f3136; }
  .tfilter.active { background: var(--brand); color: #fff; border-color: var(--brand); }
  .tfilter:hover:not(.active) { background: #35373c; color: var(--text); }
  .mini.orange { background: var(--orange); }
  .mini.orange:hover { background: #d4771a; }
  .mini.green { background: var(--green); }
  .mini.green:hover { background: #2ea04f; }
  .tacts { display: flex; gap: 5px; flex: none; }
  .tline2 { display: flex; align-items: center; gap: 6px; margin-top: 7px; flex-wrap: wrap; }
  .ttok { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1 1 240px; max-width: 560px; }
  .ttok code {
    font-family: var(--mono); font-size: 11px; color: var(--muted); background: #1e1f22;
    padding: 4px 7px; border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; flex: 1;
  }
  .ttok code.revealed { color: #c9d1e0; }
  .mini {
    font-size: 10.5px; padding: 4px 7px; border-radius: 4px; background: #4e5058; color: #fff;
    white-space: nowrap; font-weight: 600;
  }
  .mini:hover { background: #5d6069; }
  .mini.blue { background: var(--brand); }
  .mini.blue:hover { background: var(--brand-hover); }
  .mini.red { background: #a02c2f; }
  .mini.red:hover { background: #b93539; }
  .tdate { color: var(--muted); font-size: 11px; margin-left: auto; white-space: nowrap; }
  .tdetail {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px 20px;
    padding: 12px 18px 16px; background: #26282d; border-bottom: 1px solid #1e1f22;
  }
  .tdetail .f .k { color: var(--muted); font-size: 10px; text-transform: uppercase; letter-spacing: .05em; }
  .tdetail .f .v { color: var(--strong); font-size: 12.5px; word-break: break-all; font-family: var(--font); }
  .tdetail .f .v.mono { font-family: var(--mono); font-size: 11.5px; }
  .tempty { padding: 24px; color: var(--muted); }

  /* ---------------- member profile popout ---------------- */
  .ppop {
    position: fixed; z-index: 95; width: 340px; background: #232428; border-radius: 10px;
    box-shadow: 0 12px 32px rgba(0,0,0,.6); border: 1px solid #1a1b1e;
    display: none; overflow-y: auto; overflow-x: hidden; max-height: calc(100vh - 24px);
    animation: ppopIn .16s ease-out;
  }
  .ppop.show { display: block; }
  @keyframes ppopIn { from { opacity: 0; transform: translateY(8px) scale(.97); } }
  .ppop .pbanner { height: 64px; background: #5865f2; overflow: hidden; }
  .ppop .pbody { padding: 0 16px 16px; }
  .ppop .pav {
    width: 84px; height: 84px; border-radius: 50%; margin-top: -42px; border: 6px solid #232428;
    background: #5865f2; overflow: hidden; position: relative; z-index: 1;
  }
  .ppop .pav img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ppop .pnm { margin-top: 10px; display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
  .ppop .pnm b { font-size: 20px; font-weight: 800; color: var(--strong); line-height: 1.25; word-break: break-word; }
  .ppop .pbot { background: var(--brand); color: #fff; font-size: 9.5px; font-weight: 700; padding: 2px 4px; border-radius: 3px; letter-spacing: .02em; }
  .ppop .phandle { font-size: 13px; color: var(--muted); margin-top: 2px; word-break: break-all; }
  .ppop .pmeta { margin-top: 14px; display: grid; gap: 9px; }
  .ppop .pmeta .pk { font-size: 9.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 700; }
  .ppop .pmeta .pv { font-size: 12.5px; color: var(--text); margin-top: 1px; word-break: break-word; }
  .ppop .psect { margin-top: 16px; padding-top: 14px; border-top: 1px solid #1a1b1e; }
  .ppop .psect .ph {
    font-size: 10.5px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted);
    font-weight: 700; display: flex; align-items: center; gap: 6px; margin-bottom: 8px;
  }
  .ppop .psect .ph .cnt { background: #1e1f22; color: var(--muted); border-radius: 8px; padding: 0 6px; font-size: 10px; letter-spacing: 0; }
  .ppop .roles { display: flex; flex-wrap: wrap; gap: 6px; }
  .rpill {
    display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
    background: #1e1f22; border: 1px solid #2e3035; border-radius: 4px; padding: 3px 5px 3px 7px;
    font-size: 12px; color: var(--text);
  }
  .rpill .rdot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  .rpill .rname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rpill .rm {
    width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; flex: none;
    background: #3f4147; color: #c7ccd4; font-size: 10px; line-height: 1; transition: background .12s, color .12s;
  }
  .rpill .rm:hover { background: var(--red); color: #fff; }
  .ppop .emptyroles { font-size: 12px; color: var(--muted-2); }
  .ppop .addwrap { margin-top: 10px; }
  .ppop .addbtn {
    display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600;
    color: var(--text); background: #1e1f22; border: 1px dashed #4e5058; border-radius: 4px; padding: 5px 9px;
  }
  .ppop .addbtn:hover { border-color: var(--brand); color: var(--strong); background: #26282d; }
  .ppop .roledrop { margin-top: 8px; background: #1e1f22; border: 1px solid #111214; border-radius: 6px; overflow: hidden; }
  .ppop .roledrop input {
    width: 100%; background: #111214; border: 0; outline: none; color: var(--text);
    padding: 8px 10px; font-size: 12.5px; border-bottom: 1px solid #1a1b1e;
  }
  .ppop .rlist { max-height: 200px; overflow-y: auto; padding: 4px; }
  .ppop .rrow {
    display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;
    padding: 6px 8px; border-radius: 4px; font-size: 12.5px; color: var(--text);
  }
  .ppop .rrow:hover { background: #35373c; }
  .ppop .rrow .rdot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  .ppop .rrow .rname { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ppop .rrow .rcheck { color: var(--green); font-size: 12px; opacity: 0; flex: none; }
  .ppop .rrow.on .rcheck { opacity: 1; }
  .ppop .rrow.locked { opacity: .45; cursor: not-allowed; }
  .ppop .rrow.locked:hover { background: transparent; }
  .ppop .rrow .rtag { font-size: 8.5px; color: var(--muted); border: 1px solid #4e5058; border-radius: 3px; padding: 0 3px; text-transform: uppercase; letter-spacing: .03em; flex: none; }
  .ppop .rnone { padding: 10px; color: var(--muted-2); font-size: 12px; }
  .ppop .pnote { margin-top: 10px; font-size: 11.5px; color: var(--yellow); line-height: 1.45; }
  .ppop .pclose {
    position: absolute; top: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%;
    background: rgba(0,0,0,.4); color: #d6d9dd; display: grid; place-items: center; font-size: 11px; z-index: 2;
  }
  .ppop .pclose:hover { background: rgba(0,0,0,.6); color: #fff; }
  .ppop .pskel { padding: 18px 16px; color: var(--muted); font-size: 13px; display: flex; align-items: center; gap: 8px; }
  .ppop .pskel .spin {
    width: 13px; height: 13px; border-radius: 50%; border: 2px solid #4e5058; border-top-color: var(--brand);
    animation: spin .7s linear infinite; flex: none;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .msg .avatar, .msg .meta .name { cursor: pointer; }
  .msg .meta .name:hover { text-decoration: underline; }

  /* ---------------- splash ---------------- */
  #splash {
    position: fixed; inset: 0; z-index: 400; background: radial-gradient(60% 60% at 50% 35%, #3a3f63, #1a1b1e 70%);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    color: #fff; transition: opacity .35s ease, visibility .35s; text-align: center; padding: 24px;
  }
  #splash.out { opacity: 0; visibility: hidden; }
  #splash .logo { width: 66px; height: 50px; color: var(--brand); animation: pop .55s cubic-bezier(.2,.9,.3,1.2); }
  #splash h2 { margin: 20px 0 10px; font-size: 12.5px; letter-spacing: .16em; color: #b9bbbe; font-weight: 800; }
  #splash p { margin: 0; max-width: 470px; font-size: 15px; color: #dbdee1; line-height: 1.65; }
  #splash .key {
    background: #2b2d31; border: 1px solid #111214; border-bottom-width: 2px; border-radius: 4px;
    padding: 2px 7px; font-family: var(--mono); font-size: 12px; color: #fff; margin: 0 1px;
  }
  @keyframes pop { from { transform: scale(.55); opacity: 0; } }

  /* popovers / modals */
  .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: none; place-items: center; z-index: 100; }
  .backdrop.show { display: grid; }
  .modal { width: min(440px, 94vw); background: #313338; border-radius: 8px; padding: 24px; box-shadow: 0 8px 30px rgba(0,0,0,.6); }
  .modal h3 { margin: 0 0 6px; color: var(--strong); font-size: 20px; }
  .modal p { margin: 0 0 18px; color: var(--muted); font-size: 14px; }
  .modal .copyrow { display: flex; gap: 8px; }
  .modal input {
    flex: 1; background: var(--input-2); border: 0; border-radius: 4px; padding: 11px; color: var(--text);
    outline: none; font-family: var(--mono); font-size: 13px;
  }
  .modal .x { position: absolute; top: 12px; right: 16px; color: var(--muted); font-size: 18px; }
  .modal .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
  .modal .note { color: var(--muted-2); font-size: 12px; margin-top: 10px; }

  .toast {
    position: fixed; bottom: 24px; left: 50%; transform: translate(-50%, 20px); background: #1e1f22;
    color: #fff; padding: 10px 16px; border-radius: 6px; font-size: 14px; opacity: 0;
    transition: all .18s; z-index: 300; pointer-events: none; box-shadow: 0 4px 16px rgba(0,0,0,.5);
  }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }

  .emojipick {
    position: absolute; bottom: 62px; right: 16px; width: 300px; background: #2b2d31; border: 1px solid #1e1f22;
    border-radius: 8px; padding: 10px; display: none; z-index: 60; box-shadow: 0 8px 24px rgba(0,0,0,.5);
  }
  .emojipick.show { display: block; }
  .emojipick .emojis { display: grid; grid-template-columns: repeat(9, 1fr); gap: 2px; max-height: 210px; overflow-y: auto; }
  .emojipick button { font-size: 20px; height: 30px; border-radius: 4px; }
  .emojipick button:hover { background: #404249; }
  .emojipick .head { color: var(--muted); font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 2px 2px 8px; }

  /* console */
  .console {
    position: fixed; left: 72px; right: 0; bottom: 0; height: 300px; background: #0c0d0f; border-top: 1px solid #1e1f22;
    display: none; flex-direction: column; z-index: 90; font-family: var(--mono); font-size: 12px;
  }
  .console.show { display: flex; }
  .console .bar { display: flex; align-items: center; gap: 10px; padding: 6px 12px; background: #17181b; color: var(--muted); font-size: 11px; }
  .console .bar b { color: #fff; font-size: 12px; font-family: var(--font); }
  .console .bar .sp { flex: 1; }
  .console .out { flex: 1; overflow-y: auto; padding: 6px 12px; line-height: 1.55; }
  .console .line { white-space: pre-wrap; word-break: break-word; color: #c8ccd4; }
  .console .line .t { color: #4c5266; margin-right: 8px; }
  .console .line.warn { color: var(--yellow); }
  .console .line.error { color: #ff8b8d; }
  .console .line.cmd { color: #9fb0ff; }
  .console .in { display: flex; gap: 8px; padding: 8px 12px; border-top: 1px solid #1e1f22; }
  .console .in input { flex: 1; background: #101114; border: 1px solid #22252b; border-radius: 4px; padding: 7px 10px; outline: none; color: #e6e8ee; font-family: var(--mono); }

  @media (max-width: 1100px) { .members { width: 200px; flex-basis: 200px; } }
  @media (max-width: 860px) {
    .members {
      position: fixed; top: 48px; right: 0; bottom: 0; width: 216px; flex-basis: 216px;
      z-index: 70; box-shadow: -10px 0 26px rgba(0,0,0,.35);
    }
    .sidebar { width: 200px; flex-basis: 200px; }
    .rail { width: 60px; flex-basis: 60px; }
    .console { left: 60px; }
  }

  /* ---------------- light theme ---------------- */
  body.light {
    --rail: #e4e5e9;
    --sidebar: #f2f3f5;
    --sidebar-2: #e9eaed;
    --chat: #ffffff;
    --chat-hover: #f5f6f8;
    --input: #e4e5e9;
    --input-2: #ebedef;
    --line: #dcdee1;
    --text: #2e3338;
    --strong: #060607;
    --muted: #5c5e66;
    --muted-2: #7f848e;
    --link: #006ce7;
  }
  body.light .rail .sep { background: #cfd1d5; }
  body.light .rail .g { background: #ffffff; color: #313338; }
  body.light .rail .g .pill { background: #060607; }
  body.light .guildhead:hover,
  body.light .ch:hover,
  body.light .iconbtn:hover,
  body.light .iconbtn.on,
  body.light .member:hover,
  body.light .trow:hover,
  body.light .actions button:hover,
  body.light .emojipick button:hover,
  body.light .ppop .rrow:hover { background: #e4e5e9; }
  body.light .ch.active { background: #d8d9dd; color: #060607; }
  body.light .ch.active svg { color: #060607; }
  body.light .guildhead,
  body.light .topbar { border-bottom-color: #dcdee1; box-shadow: none; }
  body.light .iconbtn,
  body.light .actions button,
  body.light .composer .plus,
  body.light .composer .emoji { color: #5c5e66; }
  body.light .welcome .circle { background: #e4e5e9; color: #5c5e66; }
  body.light .actions { border-color: #dcdee1; }
  body.light .msg .content .mention { background: #e3e5fb; color: #4752c4; }
  body.light .msg .content .mention:hover { color: #fff; }
  body.light .msg .content code.inline { background: #f2f3f5; color: #c0353b; }
  body.light .msg .content pre { background: #f2f3f5; border-color: #e4e5e9; }
  body.light .msg .content blockquote { border-left-color: #c9ccd1; }
  body.light .msg .content .spoiler { background: #c9ccd1; }
  body.light .msg .content .spoiler.open { background: #e4e5e9; }
  body.light .replies .line { border-color: #c9ccd1; }
  body.light .reaction { background: #f2f3f5; }
  body.light .reaction.me { background: #e3e5fb; color: #4752c4; }
  body.light .attprev .chip { background: #f2f3f5; border-color: #dcdee1; }
  body.light .attprev .chip .x { background: #e4e5e9; color: #313338; }
  body.light .filecard,
  body.light .embed { background: #f2f3f5; border-color: #e4e5e9; }
  body.light .v2box { background: #f2f3f5; }
  body.light .embed pre { background: #e9eaed; }
  body.light .gcard .gi { background: #e4e5e9; color: #313338; }
  body.light .btn.ghost { background: #d8d9dd; color: #313338; }
  body.light .btn.ghost:hover { background: #cfd1d5; }
  body.light .tcard,
  body.light .tlist { background: #f2f3f5; }
  body.light .tlist { border: 1px solid #e4e5e9; }
  body.light .trow { border-bottom-color: #e4e5e9; }
  body.light .ttok code { background: #e4e5e9; color: #5c5e66; }
  body.light .ttok code.revealed { color: #2e3338; }
  body.light .tdetail { background: #e9eaed; border-bottom-color: #dcdee1; }
  body.light .mini { background: #d8d9dd; color: #313338; }
  body.light .mini:hover { background: #cfd1d5; }
  body.light .mini.blue { background: var(--brand); color: #fff; }
  body.light .mini.blue:hover { background: var(--brand-hover); }
  body.light .mini.red { background: #d83c3e; color: #fff; }
  body.light .mini.red:hover { background: #c0353b; }
  body.light .ppop { background: #f2f3f5; border-color: #dcdee1; box-shadow: 0 12px 32px rgba(0,0,0,.18); }
  body.light .ppop .pav { border-color: #f2f3f5; }
  body.light .ppop .psect { border-top-color: #dcdee1; }
  body.light .ppop .psect .ph .cnt,
  body.light .rpill { background: #e4e5e9; }
  body.light .rpill { border-color: #d3d6da; }
  body.light .rpill .rm { background: #c9ccd1; color: #313338; }
  body.light .ppop .addbtn { background: #e4e5e9; border-color: #b8bcc2; }
  body.light .ppop .addbtn:hover { background: #d8d9dd; }
  body.light .ppop .roledrop { background: #e9eaed; border-color: #dcdee1; }
  body.light .ppop .roledrop input { background: #f7f8fa; border-bottom-color: #dcdee1; }
  body.light .ppop .rrow .rtag { border-color: #b8bcc2; }
  body.light .ppop .pskel .spin { border-color: #c9ccd1; border-top-color: var(--brand); }
  body.light .ppop .pnote { color: #9a5b00; }
  body.light .modal { background: #ffffff; box-shadow: 0 8px 30px rgba(0,0,0,.2); }
  body.light .emojipick { background: #ffffff; border-color: #dcdee1; }
  body.light ::-webkit-scrollbar-thumb { background: #c9ccd1; }
  body.light ::-webkit-scrollbar-thumb:hover { background: #b8bcc2; }
  .ic-sun { display: none; }
  body.light .ic-sun { display: block; }
  body.light .ic-moon { display: none; }
</style>
</head>
<body>

<div id="splash">
  <svg class="logo" viewBox="0 0 127 96" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M107.7 8A105 105 0 0 0 81.7 0a74 74 0 0 0-3.4 6.9 97 97 0 0 0-29.4 0A74 74 0 0 0 45.4 0a105 105 0 0 0-26 8C3 40-2 71 1 101a106 106 0 0 0 32 16 78 78 0 0 0 6.8-11 68 68 0 0 1-10.7-5.2l2.6-2a75 75 0 0 0 64.6 0l2.6 2a68 68 0 0 1-10.7 5.2 78 78 0 0 0 6.8 11 106 106 0 0 0 32-16c4-35-6-66-20-93zM42 78c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13zm43 0c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13z"/></svg>
  <h2>DID YOU KNOW</h2>
  <p id="splashTip">Click any member to open their profile and manage their roles.</p>
</div>

<div id="gate">
  <div class="box">
    <h1>Welcome back!</h1>
    <p>Log in with the dashboard token from your service variables.</p>
    <label for="gateToken">Dashboard token</label>
    <input id="gateToken" type="password" placeholder="DASHBOARD_TOKEN" autocomplete="off" />
    <button id="gateGo">Log In</button>
    <div class="err" id="gateErr"></div>
  </div>
</div>

<div class="app hidden" id="app">
  <nav class="rail" id="rail"></nav>

  <aside class="sidebar">
    <div class="guildhead" id="guildHead">
      <span class="nm" id="guildName">Servers</span>
      <span class="chev" id="guildChev">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
      </span>
    </div>
    <div class="chanlist" id="chanlist"></div>
    <div class="me">
      <div class="av"><img id="meAvatar" alt="" /></div>
      <div class="who"><b id="meName">…</b><span id="meStatus">online</span></div>
      <button class="iconbtn" id="tokensBtn" title="Linked tokens">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2a8 8 0 0 0-7.9 9.2L2 15.3V22h6.7l1.3-1.3V18h2.7l1.3-1.3v-2.3A8 8 0 1 0 14 2zm2.5 6.5a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"/></svg>
      </button>
      <button class="iconbtn" id="consoleBtn" title="Bot console (Ctrl+\`)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm1 4v2h4V8H5zm0 4v2h7v-2H5zm0 4v2h11v-2H5zm12-8v6h2V8h-2z"/></svg>
      </button>
    </div>
  </aside>

  <section class="main" id="main">
    <header class="topbar" id="topbar">
      <span class="hash" id="topHash">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M10.4 4.2 9.6 8H14l.8-3.8h1.9L15.9 8h2.9v1.8h-3.3l-.8 3.9h3.1V15h-3.5l-.8 3.9h-1.9l.8-3.9H8.1l-.8 3.9H5.4l.8-3.9H3v-1.8h3.6l.8-3.9H4.5V8h3.9l.8-3.8h1.2zM8.8 9.8 8 13.7h4.4l.8-3.9H8.8z"/></svg>
      </span>
      <h2 id="chanName">Servers</h2>
      <div class="topic" id="chanTopic"></div>
      <div class="tools">
        <button class="iconbtn" id="inviteBtn" title="Invite people">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM2 20a6 6 0 0 1 12 0v1H2v-1zm15-9h2V8h2v3h3v2h-3v3h-2v-3h-3v-2h3V8h-2v3z"/></svg>
        </button>
        <button class="iconbtn" id="membersBtn" title="Toggle member list">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-8 1.7-8 5v2h16v-2c0-3.3-4.7-5-8-5zm8.5-2a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm.5 2c-.6 0-1.2.1-1.8.2 1.5 1.2 2.3 2.8 2.3 4.8v2h4v-2c0-2.8-2.7-5-4.5-5z"/></svg>
        </button>
        <button class="iconbtn" id="themeBtn" title="Toggle light / dark">
          <svg class="ic-moon" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          <svg class="ic-sun" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-14a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1zm0 16a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zM3 11h2a1 1 0 1 1 0 2H3a1 1 0 1 1 0-2zm16 0h2a1 1 0 1 1 0 2h-2a1 1 0 1 1 0-2zM5.6 4.2a1 1 0 0 1 1.4 0L8.4 5.6A1 1 0 0 1 7 7L5.6 5.6a1 1 0 0 1 0-1.4zm10 10a1 1 0 0 1 1.4 0l1.4 1.4a1 1 0 0 1-1.4 1.4l-1.4-1.4a1 1 0 0 1 0-1.4zm2.8-10a1 1 0 0 1 0 1.4L17 7a1 1 0 1 1-1.4-1.4l1.4-1.4a1 1 0 0 1 1.4 0zm-10 10a1 1 0 0 1 0 1.4L7 17a1 1 0 1 1-1.4-1.4l1.4-1.4a1 1 0 0 1 1.4 0z"/></svg>
        </button>
        <button class="iconbtn" id="refreshBtn" title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>
        </button>
      </div>
    </header>

    <div class="scroller" id="scroller">
      <div class="home" id="home"></div>
      <div class="home" id="tokensView" style="display:none"></div>
      <div class="msgs" id="msgs" style="display:none"></div>
      <div class="drag" id="drag"><div>Drop files to upload</div></div>
    </div>

    <div class="jump" id="jump">New messages ↓</div>

    <div class="composer" id="composer" style="display:none">
      <div class="cwrap">
        <div class="replybar" id="replybar">
          <span>Replying to <b id="replyName"></b></span>
          <button id="replyCancel" title="Cancel">✕</button>
        </div>
        <div class="attprev" id="attprev"></div>
        <div class="row">
          <button class="plus" id="attachBtn" title="Upload a file">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a1 1 0 0 1 1 1v7h7a1 1 0 1 1 0 2h-7v7a1 1 0 1 1-2 0v-7H4a1 1 0 1 1 0-2h7V4a1 1 0 0 1 1-1z"/></svg>
          </button>
          <textarea id="input" rows="1" placeholder="Message #general"></textarea>
          <button class="emoji" id="emojiBtn" title="Emoji">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-3.5 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM6.8 14.2a1 1 0 0 1 1.4-.1 5.8 5.8 0 0 0 7.6 0 1 1 0 0 1 1.3 1.5 7.8 7.8 0 0 1-10.2 0 1 1 0 0 1-.1-1.4z"/></svg>
          </button>
          <button class="send" id="sendBtn" title="Send">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2v7z"/></svg>
          </button>
        </div>
      </div>
      <div class="hint">Enter to send · Shift+Enter for a new line · drop files anywhere</div>
    </div>
  </section>

  <aside class="members hidden" id="members"></aside>

  <div class="ppop" id="ppop"></div>

  <div class="emojipick" id="emojipick">
    <div class="head">Frequently used</div>
    <div class="emojis" id="emojis"></div>
  </div>

  <div class="console" id="console">
    <div class="bar">
      <b>bot console</b>
      <span id="logCount">0 lines</span>
      <span class="sp"></span>
      <button class="iconbtn" id="consoleClear" title="Clear" style="width:24px;height:24px;color:#949ba4">✕</button>
    </div>
    <div class="out" id="logOut"></div>
    <div class="in">
      <input id="consoleInput" placeholder="help" autocomplete="off" spellcheck="false" />
      <button class="btn" id="consoleRun" style="padding:6px 12px">run</button>
    </div>
  </div>

  <input type="file" id="fileInput" multiple style="display:none" />

  <div class="backdrop" id="modal">
    <div class="modal" style="position:relative">
      <button class="x" id="modalX">✕</button>
      <h3 id="modalTitle">Invite people</h3>
      <p id="modalSub"></p>
      <div class="copyrow">
        <input id="inviteUrl" readonly placeholder="https://discord.gg/…" />
        <button class="btn" id="copyInvite">Copy</button>
      </div>
      <div class="note" id="modalNote"></div>
      <div class="actions">
        <button class="btn ghost" id="modalClose">Close</button>
        <button class="btn" id="inviteCreate">Create link</button>
      </div>
    </div>
  </div>

  <div class="toast" id="toast"></div>
</div>

<script>
const \$ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = {
  token: localStorage.getItem("questify.dash") || "",
  view: "home",
  tokenFilter: "all",
  me: null,
  guild: null,
  guildId: null,
  channelId: null,
  messages: [],
  tokens: null,
  revealed: {},
  oldest: null,
  newest: null,
  replyTo: null,
  pending: [],
  busy: false,
  membersOpen: false,
  collapsed: new Set(),
  lastTypingPing: 0,
};

// ---------------- api ----------------
async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "x-dash-token": state.token, ...(opts.body && !(opts.body instanceof Blob) ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) },
  });
  if (res.status === 401) { lock("Session expired"); throw new Error("unauthorized"); }
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : await res.text();
  if (!res.ok) throw new Error(data?.error || data?.message || ("HTTP " + res.status));
  return data;
}

function lock(msg) {
  state.token = "";
  localStorage.removeItem("questify.dash");
  \$("app").classList.add("hidden");
  \$("gate").style.display = "grid";
  \$("gateErr").textContent = msg || "";
}

function toast(text) {
  const t = \$("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 1800);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      toast(ok ? "Copied to clipboard" : "Copy blocked — select the text manually");
      return ok;
    } catch {
      toast("Copy blocked — select the text manually");
      return false;
    }
  }
}

// ---------------- render: rail, channels, members ----------------
const initials = (name) => (name || "?").split(/\\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function renderRail() {
  const rail = \$("rail");
  rail.innerHTML = "";
  const home = document.createElement("button");
  home.className = "g home" + (!state.guildId && state.view !== "tokens" ? " active" : "");
  home.title = "Servers";
  home.innerHTML = '<span class="pill"></span><svg width="28" height="28" viewBox="0 0 127 96" fill="#fff"><path d="M107.7 8A105 105 0 0 0 81.7 0a74 74 0 0 0-3.4 6.9 97 97 0 0 0-29.4 0A74 74 0 0 0 45.4 0a105 105 0 0 0-26 8C3 40-2 71 1 101a106 106 0 0 0 32 16 78 78 0 0 0 6.8-11 68 68 0 0 1-10.7-5.2l2.6-2a75 75 0 0 0 64.6 0l2.6 2a68 68 0 0 1-10.7 5.2 78 78 0 0 0 6.8 11 106 106 0 0 0 32-16c4-35-6-66-20-93zM42 78c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13zm43 0c-6 0-11-6-11-13s5-13 11-13 11 6 11 13-5 13-11 13z"/></svg>';
  home.onclick = () => openHome();
  rail.appendChild(home);

  const sep = document.createElement("div");
  sep.className = "sep";
  rail.appendChild(sep);

  for (const g of state.me?.guilds || []) {
    const el = document.createElement("button");
    el.className = "g" + (g.id === state.guildId ? " active" : "");
    el.title = g.name;
    el.innerHTML =
      '<span class="pill"></span>' +
      (g.icon ? '<img src="' + esc(g.icon) + '" alt="" loading="lazy">' : esc(initials(g.name)));
    el.onclick = () => openGuild(g.id);
    rail.appendChild(el);
  }
}

function renderChannels() {
  const box = \$("chanlist");
  box.innerHTML = "";
  const g = state.guild;
  if (!g) {
    box.innerHTML = '<div class="ch" style="cursor:default">All ' + (state.me?.guilds.length || 0) + ' servers</div>';
    return;
  }
  const cats = g.channels.filter((c) => c.type === 4).sort((a, b) => a.position - b.position);
  const loose = g.channels.filter((c) => c.type !== 4 && !c.parentId).sort((a, b) => a.position - b.position);
  const byCat = (catId) => g.channels.filter((c) => c.parentId === catId).sort((a, b) => a.position - b.position);

  const iconFor = (c) => {
    if (c.type === 2 || c.type === 13) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a4 4 0 0 0-4 4v5a4 4 0 0 0 8 0V7a4 4 0 0 0-4-4zm-7 9a7 7 0 0 0 6 6.9V22h2v-3.1a7 7 0 0 0 6-6.9h-2a5 5 0 0 1-10 0H5z"/></svg>';
    }
    if (c.type === 5) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>';
    }
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11 4 10.3 8H14l.7-4h1.8l-.7 4h2.9v1.8h-3.3l-.7 4h3.1V15h-3.5l-.7 4h-1.8l.7-4H8.8l-.7 4H6.3l.7-4H4v-1.8h3.4l.7-4H5V8h3.5l.7-4H11zM9.2 9.8l-.7 4h4.2l.7-4H9.2z"/></svg>';
  };

  const addChannel = (c, parent) => {
    const el = document.createElement("div");
    const voice = c.type === 2 || c.type === 13;
    el.className = "ch" + (c.id === state.channelId ? " active" : "") + (voice ? " voice" : "");
    el.innerHTML = iconFor(c) + '<span class="nm">' + esc(c.name) + "</span>";
    if (!voice) el.onclick = () => openChannel(c.id);
    el.title = c.topic || c.name;
    parent.appendChild(el);
  };

  const addCat = (name, id) => {
    const el = document.createElement("div");
    const collapsed = state.collapsed.has(id);
    el.className = "cat" + (collapsed ? " collapsed" : "");
    el.innerHTML =
      '<svg class="arrow" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>' +
      esc(name);
    el.onclick = () => {
      if (state.collapsed.has(id)) state.collapsed.delete(id);
      else state.collapsed.add(id);
      renderChannels();
    };
    box.appendChild(el);
    return !collapsed;
  };

  for (const c of loose) addChannel(c, box);
  for (const cat of cats) {
    const open = addCat(cat.name, cat.id);
    if (!open) continue;
    for (const c of byCat(cat.id)) addChannel(c, box);
  }
}

function renderMembers() {
  const box = \$("members");
  if (!state.guild) { box.innerHTML = ""; return; }
  const groups = new Map();
  for (const m of state.guildMemberList || []) {
    const key = m.topRole ? m.topRole.name : "Members";
    if (!groups.has(key)) groups.set(key, { color: m.topRole?.color || null, list: [] });
    groups.get(key).list.push(m);
  }
  const order = [...groups.entries()].sort((a, b) => {
    const pa = a[1].list[0]?.topPosition ?? 0;
    const pb = b[1].list[0]?.topPosition ?? 0;
    return pb - pa;
  });
  let html = "";
  for (const [name, group] of order) {
    const color = group.color && group.color !== "#000000" ? group.color : "";
    html += '<div class="mgroup">' + esc(name) + " — " + group.list.length + "</div>";
    for (const m of group.list.slice(0, 200)) {
      html +=
        '<div class="member" data-id="' + m.id + '" title="' + esc(m.display + " (@" + m.username + ")") + '">' +
        '<div class="av"><img src="' + esc(m.avatar) + '" alt="" loading="lazy"></div>' +
        '<div class="info"><div class="nm" style="color:' + esc(color) + '">' + esc(m.display) +
        (m.bot ? '<span class="tagbot">BOT</span>' : "") + "</div>" +
        '<div class="sub">@' + esc(m.username) + "</div></div></div>";
    }
  }
  box.innerHTML = html || '<div class="empty">No members</div>';
  box.querySelectorAll(".member").forEach((el) => {
    el.onclick = () => openMemberProfile(el.dataset.id, el);
  });
}

function renderHome() {
  const home = \$("home");
  home.style.display = "block";
  \$("msgs").style.display = "none";
  \$("composer").style.display = "none";
  \$("topHash").style.display = "none";
  \$("chanName").textContent = "Servers";
  \$("chanTopic").textContent = state.me ? state.me.guilds.length + " connected" : "";
  \$("members").classList.add("hidden");
  const guilds = state.me?.guilds || [];
  home.innerHTML =
    "<h1>Your servers</h1><div class='sub'>" + guilds.length + " servers · " +
    guilds.reduce((a, g) => a + (g.members || 0), 0) + " members total</div><div class='cards'>" +
    guilds
      .map(
        (g) =>
          "<div class='gcard'><div class='gi'>" +
          (g.icon ? "<img src='" + esc(g.icon) + "' alt=''>" : esc(initials(g.name))) +
          "</div><div class='gt'><b>" + esc(g.name) + "</b><span>" + (g.members ?? "?") + " members</span>" +
          "<div class='acts'><button class='btn' data-open='" + g.id + "'>Open</button>" +
          "<button class='btn ghost' data-invite='" + g.id + "'>Invite</button></div>" +
          "</div></div>",
      )
      .join("") +
    "</div>";
  home.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openGuild(b.dataset.open)));
  home.querySelectorAll("[data-invite]").forEach((b) => (b.onclick = () => openInviteModal(b.dataset.invite)));
  renderChannels();
  renderRail();
  \$("tokensBtn").classList.remove("on");
}

// ---------------- linked tokens ----------------
function stripView() {
  \$("home").style.display = "none";
  \$("tokensView").style.display = "none";
  \$("msgs").style.display = "none";
  \$("composer").style.display = "none";
  \$("members").classList.add("hidden");
}

async function openTokens(force = false, opts = {}) {
  closeProfile();
  state.view = "tokens";
  state.guildId = null;
  state.guild = null;
  state.channelId = null;
  state.messages = [];
  if (!opts.fromRoute) setRoute("/tokens");
  stripView();
  \$("tokensBtn").classList.add("on");
  \$("guildName").textContent = "Linked tokens";
  \$("topHash").style.display = "none";
  \$("chanName").textContent = "Linked tokens";
  \$("chanTopic").textContent = "every account linked to the bot";
  const view = \$("tokensView");
  view.style.display = "block";
  view.innerHTML = '<div class="tpage"><div class="sub">checking tokens…</div></div>';
  renderRail();
  renderChannels();
  try {
    const filter = state.tokenFilter || "all";
    const qs = force ? "?force=1" : "";
    const sep = force ? "&" : "?";
    const data = await api("/api/tokens" + qs + sep + "filter=" + filter);
    state.tokens = data;
    renderTokens();
  } catch (e) {
    view.innerHTML = '<div class="tpage"><h1>Linked tokens</h1><div class="sub">' + esc(e.message) + "</div></div>";
  }
}

const fmtDate = (ts) => new Date(ts).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function tokenRowHtml(e) {
  const p = e.profile;
  const name = p ? p.global : "(name unavailable)";
  const sub = p ? "@" + p.username + " · " + e.user_id : "user id " + e.user_id;
  const banned = e.banned;
  return (
    "<div class='trow" + (banned ? " banned" : "") + "' data-row='" + e.user_id + "'>" +
    "<span class='dot " + (banned ? "banned" : e.valid ? "valid" : "invalid") + "' title='" + (banned ? "banned" : e.valid ? "valid" : "dead") + "'></span>" +
    (p && p.avatar ? "<img class='tav' src='" + esc(p.avatar) + "' alt='' loading='lazy'>" : "<span class='tav'></span>") +
    "<div class='tmain'>" +
    "<div class='tline1'>" +
    "<div class='tn'><b>" + esc(name) + "</b><span>" + esc(sub) + "</span></div>" +
    "<div class='tstat " + (banned ? "banned" : e.valid ? "valid" : "invalid") + "'>" + (banned ? "banned" : e.valid ? "valid" : "invalid") + "</div>" +
    "<div class='tacts'><button class='mini' data-act='check'>check</button>" +
    "<button class='mini red' data-act='unlink'>unlink</button>" +
    (banned ? "<button class='mini green' data-act='unban'>unban</button>" : "<button class='mini orange' data-act='ban'>ban</button>") +
    "</div>" +
    "</div>" +
    "<div class='tline2'>" +
    "<div class='ttok'><code data-mask" + (state.revealed[e.user_id] ? " class='revealed'" : "") + ">" +
    esc(state.revealed[e.user_id] || e.masked) + "</code>" +
    "<button class='mini' data-act='reveal'>reveal</button>" +
    "<button class='mini blue' data-act='copy'>copy</button></div>" +
    "<span class='tdate'>linked " + esc(fmtDate(e.added_at)) + "</span>" +
    "</div></div></div>" +
    "<div class='tdetail' data-detail='" + e.user_id + "' style='display:none'>" +
    detailFields(e) +
    "</div>"
  );
}

function detailFields(e) {
  const p = e.profile;
  const f = (k, v, mono) => "<div class='f'><div class='k'>" + k + "</div><div class='v" + (mono ? " mono" : "") + "'>" + esc(v ?? "—") + "</div></div>";
  let html = "";
  if (p) {
    html += f("user id", p.id, true);
    html += f("username", "@" + p.username);
    html += f("display name", p.global);
    html += f("email", p.email);
    html += f("phone", p.phone);
    html += f("verified", p.verified ? "yes" : "no");
    html += f("2fa", p.mfa ? "enabled" : "disabled");
    html += f("locale", p.locale);
    html += f("nitro", p.premium === 0 ? "none" : "tier " + (p.premium === 1 ? "1 (classic)" : p.premium === 2 ? "2" : p.premium === 3 ? "3 (basic)" : p.premium));
    html += f("account created", fmtDate(Date.parse(p.created)));
  }
  html += f("linked at", fmtDate(e.added_at));
  html += f("http status", e.status ? String(e.status) : "no response", true);
  if (e.error) html += f("error", e.error);
  return html;
}

function renderTokens() {
  const view = \$("tokensView");
  const d = state.tokens;
  if (!d) return;
  const s = d.summary;
  const filter = state.tokenFilter || "all";
  view.innerHTML =
    '<div class="tpage">' +
    "<h1>Linked tokens</h1>" +
    '<div class="sub">' + s.total + " accounts · " + s.valid + " valid · " + s.invalid + " dead" + (s.banned !== undefined ? " · " + s.banned + " banned" : "") + " · checked " + esc(fmtDate(s.checked_at)) + "</div>" +
    '<div class="tsum">' +
    "<div class='tcard'><div class='k'>total</div><div class='v'>" + s.total + "</div></div>" +
    "<div class='tcard'><div class='k'>valid</div><div class='v' style='color:var(--green)'>" + s.valid + "</div></div>" +
    "<div class='tcard'><div class='k'>dead</div><div class='v' style='color:var(--red)'>" + s.invalid + "</div></div>" +
    (s.banned !== undefined ? "<div class='tcard'><div class='k'>banned</div><div class='v' style='color:var(--orange)'>" + s.banned + "</div></div>" : "") +
    "<button class='btn' id='tokRefresh' style='margin-left:auto;align-self:center'>Re-check all</button>" +
    "</div>" +
    '<div class="tfilters">' +
    "<button class='tfilter" + (filter === "all" ? " active" : "") + "' data-filter='all'>All</button>" +
    "<button class='tfilter" + (filter === "valid" ? " active" : "") + "' data-filter='valid'>Valid only</button>" +
    "<button class='tfilter" + (filter === "banned" ? " active" : "") + "' data-filter='banned'>Banned</button>" +
    "</div>" +
    '<div class="tlist">' +
    (d.entries.length ? d.entries.map(tokenRowHtml).join("") : "<div class='tempty'>" + (filter === "banned" ? "no banned accounts" : filter === "valid" ? "no valid accounts" : "no linked tokens yet") + "</div>") +
    "</div></div>";

  const refresh = \$("tokRefresh");
  if (refresh) refresh.onclick = () => openTokens(true);

  view.querySelectorAll(".tfilter").forEach((btn) => {
    btn.onclick = () => {
      state.tokenFilter = btn.dataset.filter;
      openTokens(true);
    };
  });

  view.querySelectorAll(".trow").forEach((row) => {
    const id = row.dataset.row;
    const entry = () => state.tokens.entries.find((e) => e.user_id === id);
    const detail = view.querySelector("[data-detail='" + id + "']");
    row.onclick = () => {
      if (!detail) return;
      detail.style.display = detail.style.display === "none" ? "grid" : "none";
    };

    row.querySelector("[data-act='reveal']").onclick = async (ev) => {
      ev.stopPropagation();
      const code = row.querySelector("[data-mask]");
      if (state.revealed?.[id]) {
        code.textContent = state.revealed[id];
        code.classList.add("revealed");
        return;
      }
      try {
        const r = await api("/api/tokens/reveal", { method: "POST", body: JSON.stringify({ user_id: id }) });
        state.revealed = state.revealed || {};
        state.revealed[id] = r.token;
        code.textContent = r.token;
        code.classList.add("revealed");
      } catch (e) {
        toast(e.message);
      }
    };

    row.querySelector("[data-act='copy']").onclick = async (ev) => {
      ev.stopPropagation();
      try {
        const token = state.revealed?.[id] || (await api("/api/tokens/reveal", { method: "POST", body: JSON.stringify({ user_id: id }) })).token;
        state.revealed = state.revealed || {};
        state.revealed[id] = token;
        await copy(token);
      } catch (e) {
        toast(e.message);
      }
    };

    row.querySelector("[data-act='check']").onclick = async (ev) => {
      ev.stopPropagation();
      const btn = ev.currentTarget;
      btn.textContent = "…";
      try {
        const r = await api("/api/tokens/check", { method: "POST", body: JSON.stringify({ user_id: id }) });
        const e = entry();
        if (e) {
          e.valid = r.valid;
          e.status = r.status;
          e.error = r.error || null;
          e.profile = r.profile || e.profile;
          e.checked_at = Date.now();
        }
        state.tokens.summary = {
          ...state.tokens.summary,
          valid: state.tokens.entries.filter((x) => x.valid && !x.banned).length,
          invalid: state.tokens.entries.filter((x) => !x.valid && !x.banned).length,
          banned: state.tokens.entries.filter((x) => x.banned).length,
          checked_at: Date.now(),
        };
        renderTokens();
      } catch (e) {
        toast(e.message);
        btn.textContent = "check";
      }
    };

    row.querySelector("[data-act='unlink']").onclick = async (ev) => {
      ev.stopPropagation();
      const e = entry();
      if (!confirm("Unlink " + (e?.profile?.global || id) + "? Their stored token is deleted.")) return;
      try {
        await api("/api/tokens/unlink", { method: "POST", body: JSON.stringify({ user_id: id }) });
        state.tokens.entries = state.tokens.entries.filter((x) => x.user_id !== id);
        state.tokens.summary = {
          total: state.tokens.entries.length,
          valid: state.tokens.entries.filter((x) => x.valid && !x.banned).length,
          invalid: state.tokens.entries.filter((x) => !x.valid && !x.banned).length,
          banned: state.tokens.entries.filter((x) => x.banned).length,
          checked_at: Date.now(),
        };
        renderTokens();
        toast("unlinked");
      } catch (err) {
        toast(err.message);
      }
    };

    const banBtn = row.querySelector("[data-act='ban']");
    if (banBtn) banBtn.onclick = async (ev) => {
      ev.stopPropagation();
      const e = entry();
      if (!confirm("Ban " + (e?.profile?.global || id) + " from using the bot?")) return;
      try {
        await api("/api/tokens/ban", { method: "POST", body: JSON.stringify({ user_id: id }) });
        const e = entry();
        if (e) e.banned = true;
        state.tokens.summary = {
          ...state.tokens.summary,
          valid: state.tokens.entries.filter((x) => x.valid && !x.banned).length,
          invalid: state.tokens.entries.filter((x) => !x.valid && !x.banned).length,
          banned: state.tokens.entries.filter((x) => x.banned).length,
        };
        renderTokens();
        toast("banned");
      } catch (err) {
        toast(err.message);
      }
    };

    const unbanBtn = row.querySelector("[data-act='unban']");
    if (unbanBtn) unbanBtn.onclick = async (ev) => {
      ev.stopPropagation();
      const e = entry();
      if (!confirm("Unban " + (e?.profile?.global || id) + "?")) return;
      try {
        await api("/api/tokens/unban", { method: "POST", body: JSON.stringify({ user_id: id }) });
        const e = entry();
        if (e) e.banned = false;
        state.tokens.summary = {
          ...state.tokens.summary,
          valid: state.tokens.entries.filter((x) => x.valid && !x.banned).length,
          invalid: state.tokens.entries.filter((x) => !x.valid && !x.banned).length,
          banned: state.tokens.entries.filter((x) => x.banned).length,
        };
        renderTokens();
        toast("unbanned");
      } catch (err) {
        toast(err.message);
      }
    };
  });
}

// ---------------- markdown ----------------
function inline(text, guild) {
  const codes = [];
  let s = esc(text);
  s = s.replace(/\`\`\`([\\s\\S]*?)\`\`\`/g, (_, c) => {
    codes.push("<pre>" + c.replace(/^\\n/, "") + "</pre>");
    return "\\u0000" + (codes.length - 1) + "\\u0000";
  });
  s = s.replace(/\`([^\`\\n]+)\`/g, (_, c) => {
    codes.push('<code class="inline">' + c + "</code>");
    return "\\u0000" + (codes.length - 1) + "\\u0000";
  });
  s = s.replace(/(https?:\\/\\/[^\\s<]+)/g, (u) => "<a href='" + u + "' target='_blank' rel='noreferrer'>" + u + "</a>");
  s = s.replace(/\\|\\|(.+?)\\|\\|/g, '<span class="spoiler">\$1</span>');
  s = s.replace(/\\*\\*\\*(.+?)\\*\\*\\*/g, "<strong><em>\$1</em></strong>");
  s = s.replace(/\\*\\*(.+?)\\*\\*/g, "<strong>\$1</strong>");
  s = s.replace(/\\*(.+?)\\*/g, "<em>\$1</em>");
  s = s.replace(/__(.+?)__/g, "<u>\$1</u>");
  s = s.replace(/~~(.+?)~~/g, "<s>\$1</s>");
  s = s.replace(/\\n&gt; (.+)/g, "\\n<blockquote>\$1</blockquote>");
  s = s.replace(/&lt;@!?(\\d+)&gt;/g, '<span class="mention">@\$1</span>');
  s = s.replace(/&lt;#(\\d+)&gt;/g, (_, id) => {
    const c = guild?.channels.find((x) => x.id === id);
    return '<span class="mention">#' + esc(c ? c.name : id) + "</span>";
  });
  s = s.replace(/&lt;@&amp;(\\d+)&gt;/g, (_, id) => {
    const r = guild?.roles.find((x) => x.id === id);
    return '<span class="mention">@' + esc(r ? r.name : id) + "</span>";
  });
  s = s.replace(/&lt;a?:(\\w+):(\\d+)&gt;/g, (_, name, id) =>
    '<img src="https://cdn.discordapp.com/emojis/' + id + '.png?size=24" alt=":' + name + ':" style="width:20px;height:20px;vertical-align:-4px">',
  );
  s = s.replace(/\\u0000(\\d+)\\u0000/g, (_, i) => codes[Number(i)] || "");
  return s.replace(/\\n/g, "<br>");
}

const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : b > 1024 ? Math.round(b / 1024) + " KB" : b + " B");

const fmtTime = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const hhmm = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return "Today at " + hhmm;
  if (d.toDateString() === yest.toDateString()) return "Yesterday at " + hhmm;
  return d.toLocaleDateString() + " " + hhmm;
};

function attachmentsHtml(m) {
  if (!m.attachments || !m.attachments.length) return "";
  return (
    '<div class="att">' +
    m.attachments
      .map((a) => {
        const t = a.type || "";
        if (t.startsWith("image/") || /\\.(png|jpe?g|gif|webp|avif)\$/i.test(a.name)) {
          return "<a href='" + esc(a.url) + "' target='_blank' rel='noreferrer'><img src='" + esc(a.proxy || a.url) + "' alt='" + esc(a.name) + "' loading='lazy'></a>";
        }
        if (t.startsWith("video/") || /\\.(mp4|webm|mov)\$/i.test(a.name)) {
          return "<video src='" + esc(a.url) + "' controls preload='metadata'></video>";
        }
        if (t.startsWith("audio/") || /\\.(mp3|ogg|wav|m4a)\$/i.test(a.name)) {
          return "<audio src='" + esc(a.url) + "' controls></audio>";
        }
        const ext = (a.name.split(".").pop() || "file").slice(0, 4).toUpperCase();
        return (
          "<a class='filecard' href='" + esc(a.url) + "' target='_blank' rel='noreferrer'>" +
          "<span class='ic'>" + esc(ext) + "</span><span><span class='fn'>" + esc(a.name) + "</span>" +
          "<span class='fs'>" + fmtSize(a.size) + "</span></span></a>"
        );
      })
      .join("") +
    "</div>"
  );
}

function embedsHtml(m) {
  if (!m.embeds || !m.embeds.length) return "";
  return m.embeds
    .map((e) => {
      const color = e.color != null ? "#" + e.color.toString(16).padStart(6, "0") : "#5865f2";
      return (
        "<div class='embed' style='border-left-color:" + color + "'>" +
        (e.author ? "<div class='efoot'>" + esc(e.author) + "</div>" : "") +
        (e.title ? "<div class='et'>" + (e.url ? "<a href='" + esc(e.url) + "' target='_blank' rel='noreferrer' style='color:inherit'>" + esc(e.title) + "</a>" : esc(e.title)) + "</div>" : "") +
        (e.description ? "<div class='ed'>" + inline(e.description, state.guild) + "</div>" : "") +
        (e.fields || []).map((f) => "<div class='ef'><b>" + esc(f.name) + "</b>" + inline(f.value, state.guild) + "</div>").join("") +
        (e.image ? "<img src='" + esc(e.image) + "' alt=''>" : "") +
        (e.footer ? "<div class='efoot'>" + esc(e.footer) + "</div>" : "") +
        "</div>"
      );
    })
    .join("");
}

function v2Html(m) {
  if (!m.v2) return "";
  const color = m.v2.color != null ? "#" + m.v2.color.toString(16).padStart(6, "0") : "#5865f2";
  return (
    "<div class='v2box' style='border-left-color:" + color + "'>" +
    (m.v2.blocks || []).map((b) => "<div class='v2t'>" + inline(b, state.guild) + "</div>").join("") +
    (m.v2.images || []).map((u) => "<img src='" + esc(u) + "' alt=''>").join("") +
    "</div>"
  );
}

function reactionsHtml(m) {
  if (!m.reactions || !m.reactions.length) return "";
  return (
    "<div class='reactions'>" +
    m.reactions
      .map((r) => {
        const emoji = r.id
          ? "<img src='https://cdn.discordapp.com/emojis/" + r.id + (r.animated ? ".gif" : ".png") + "?size=24' alt=''>"
          : esc(r.name);
        return (
          "<button class='reaction" + (r.me ? " me" : "") + "' data-emoji='" + esc(r.emoji) + "'>" +
          emoji + "<span class='cnt'>" + r.count + "</span></button>"
        );
      })
      .join("") +
    "</div>"
  );
}

function messageHtml(m, prev) {
  const grouped = prev && prev.author.id === m.author.id && m.ts - prev.ts < 7 * 60_000 && !m.reply;
  const canEdit = m.author.id === state.me?.user.id;
  const hideName = m.author.username === "Discord";
  return (
    "<div class='msg" + (grouped ? " grouped" : "") + "' data-id='" + m.id + "'>" +
    "<div class='stamp'>" + new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "</div>" +
    "<div class='avatar'>" + (m.author.avatar ? "<img src='" + esc(m.author.avatar) + "' alt='' loading='lazy'>" : esc(initials(m.author.username))) + "</div>" +
    "<div class='body'>" +
    (m.reply ? "<div class='replies'><span class='line'></span><b>" + esc(m.reply.author) + "</b> " + esc(m.reply.content) + "</div>" : "") +
    "<div class='meta'><span class='name'>" + esc(m.author.global) + "</span>" +
    (m.author.bot ? "<span class='bot'>✓ BOT</span>" : "") +
    "<span class='time'>" + fmtTime(m.ts) + "</span></div>" +
    (m.content ? "<div class='content'>" + inline(m.content, state.guild) + "</div>" : "") +
    v2Html(m) +
    attachmentsHtml(m) +
    embedsHtml(m) +
    reactionsHtml(m) +
    (m.edited ? "<span style='font-size:10px;color:var(--muted-2)'> (edited)</span>" : "") +
    "</div>" +
    "<div class='actions'>" +
    "<button data-act='react' title='Add reaction'>😀</button>" +
    "<button data-act='reply' title='Reply'>↩</button>" +
    (canEdit ? "<button data-act='edit' title='Edit'>✏️</button>" : "") +
    (canEdit ? "<button data-act='delete' class='danger' title='Delete'>🗑</button>" : "") +
    "</div></div>"
  );
}

function renderMessages({ keepScroll = false } = {}) {
  const box = \$("msgs");
  const scroller = \$("scroller");
  const atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 60;
  const oldHeight = scroller.scrollHeight;
  const oldTop = scroller.scrollTop;

  let html = "";
  let prev = null;
  for (const m of state.messages) {
    html += messageHtml(m, prev);
    prev = m;
  }
  box.innerHTML = html || "<div class='welcome'><p>No messages here yet — say hi.</p></div>";

  box.querySelectorAll(".msg").forEach((el) => wireMessage(el));

  if (keepScroll) scroller.scrollTop = scroller.scrollHeight - oldHeight + oldTop;
  else if (atBottom || !keepScroll) scroller.scrollTop = scroller.scrollHeight;
}

function patchMessage(m) {
  const el = document.querySelector(".msg[data-id='" + m.id + "']");
  if (!el) return;
  const idx = state.messages.findIndex((x) => x.id === m.id);
  if (idx >= 0) state.messages[idx] = m;
  const body = el.querySelector(".body");
  if (!body) return;
  body.querySelector(".content")?.remove();
  const content = document.createElement("div");
  content.className = "content";
  content.innerHTML = inline(m.content, state.guild);
  body.insertBefore(content, body.querySelector(".att, .reactions, .embed"));
}

function wireMessage(el) {
  const id = el.dataset.id;
  const find = () => state.messages.find((m) => m.id === id);

  el.querySelectorAll(".reaction").forEach((b) => {
    b.onclick = async () => {
      const m = find();
      const r = m?.reactions.find((x) => x.emoji === b.dataset.emoji);
      if (!m) return;
      try {
        await api("/api/react", { method: "POST", body: JSON.stringify({ channel: state.channelId, message: m.id, emoji: b.dataset.emoji, remove: r?.me }) });
        if (r) { r.count += r.me ? -1 : 1; r.me = !r.me; if (r.count <= 0) m.reactions = m.reactions.filter((x) => x !== r); }
        else m.reactions.push({ emoji: b.dataset.emoji, name: b.dataset.emoji, id: null, count: 1, me: true, animated: false });
        rerenderOne(id);
      } catch (e) { toast(e.message); }
    };
  });

  el.querySelectorAll(".actions [data-act]").forEach((b) => {
    b.onclick = (ev) => {
      ev.stopPropagation();
      const m = find();
      if (!m) return;
      const act = b.dataset.act;
      if (act === "react") return openReactPicker(b, m);
      if (act === "reply") { setReply(m); return; }
      if (act === "edit") return editMessage(m, el);
      if (act === "delete") return deleteMessage(m);
    };
  });

  el.querySelectorAll(".spoiler").forEach((s) => (s.onclick = () => s.classList.toggle("open")));

  const authorId = find()?.author?.id;
  if (authorId) {
    el.querySelector(".avatar").onclick = () => openMemberProfile(authorId, el.querySelector(".avatar"));
    const nm = el.querySelector(".meta .name");
    if (nm) nm.onclick = () => openMemberProfile(authorId, nm);
  }
}

function rerenderOne(id) {
  const m = state.messages.find((x) => x.id === id);
  if (!m) return;
  const el = document.querySelector(".msg[data-id='" + id + "']");
  if (!el) return;
  const idx = state.messages.indexOf(m);
  const tmp = document.createElement("div");
  tmp.innerHTML = messageHtml(m, state.messages[idx - 1]);
  const fresh = tmp.firstElementChild;
  el.replaceWith(fresh);
  wireMessage(fresh);
}

let reactTarget = null;
function openReactPicker(anchor, m) {
  reactTarget = m;
  const pick = \$("emojipick");
  pick.classList.add("show");
  pick.dataset.mode = "react";
  pick.querySelector(".head").textContent = "React to message";
  pick.style.right = "24px";
  pick.style.bottom = "120px";
}

// ---------------- guild / channel ----------------
async function openGuild(id, opts = {}) {
  closeProfile();
  try {
    const g = await api("/api/guild?id=" + encodeURIComponent(id));
    state.view = "guild";
    state.guild = g;
    state.guildId = g.id;
    state.channelId = null;
    state.messages = [];
    state.replyTo = null;
    \$("tokensView").style.display = "none";
    \$("tokensBtn").classList.remove("on");
    \$("guildName").textContent = g.name;
    renderRail();
    renderChannels();
    renderMembers();
    const target = opts.channelId
      ? g.channels.find((c) => c.id === opts.channelId)
      : opts.channelSlug
      ? g.channels.find((c) => slugify(c.name) === opts.channelSlug)
      : null;
    const first =
      target ||
      g.channels.filter((c) => c.type === 0 || c.type === 5).sort((a, b) => a.position - b.position)[0] || null;
    if (first) openChannel(first.id, { silent: true });
    else {
      \$("home").style.display = "none";
      \$("msgs").style.display = "none";
      \$("composer").style.display = "none";
      \$("chanName").textContent = g.name;
      \$("chanTopic").textContent = "no text channels";
    }
    const chName = first ? g.channels.find((c) => c.id === first.id)?.name : "";
    setRoute("/server/" + slugify(g.name) + (first ? "/" + slugify(chName) : ""), Boolean(opts.fromRoute));
    loadMembers(g.id);
  } catch (e) {
    toast(e.message);
  }
}

async function loadMembers(guildId) {
  try {
    const data = await api("/api/members?id=" + encodeURIComponent(guildId));
    if (state.guildId !== guildId) return;
    state.guildMemberList = data.members;
    renderMembers();
  } catch {}
}

// ---------------- member profile + roles ----------------
const fmtDay = (ts) => (ts ? new Date(ts).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "—");
const roleColor = (c) => (c && c !== "#000000" ? c : "#99aab5");

function closeProfile() {
  state.pprof = null;
  state.profileRect = null;
  const pop = \$("ppop");
  pop.classList.remove("show");
  pop.innerHTML = "";
}

function positionProfile() {
  const pop = \$("ppop");
  if (!pop.classList.contains("show")) return;
  const w = Math.min(340, window.innerWidth - 24);
  const h = Math.min(pop.offsetHeight || 440, window.innerHeight - 24);
  const RAIL = window.innerWidth > 860 ? 72 : 60;
  let rect = state.profileRect;
  if (rect && !rect.width && !rect.height) rect = null;
  let left;
  let top;
  if (rect) {
    left = rect.left - w - 10;
    if (left < RAIL + 4) left = rect.right + 10;
    top = rect.top - 24;
  } else {
    left = (window.innerWidth - w) / 2;
    top = 64;
  }
  left = Math.max(RAIL + 4, Math.min(left, window.innerWidth - w - 12));
  top = Math.max(12, Math.min(top, window.innerHeight - h - 12));
  pop.style.width = w + "px";
  pop.style.left = left + "px";
  pop.style.top = top + "px";
  pop.style.maxHeight = Math.min(window.innerHeight - 24, 660) + "px";
}

function rolePillHtml(r, editable) {
  return (
    "<span class='rpill' title='" + esc(r.name) + "'>" +
    "<span class='rdot' style='background:" + esc(roleColor(r.color)) + "'></span>" +
    "<span class='rname'>" + esc(r.name) + "</span>" +
    (editable ? "<button class='rm' data-remove='" + r.id + "' title='Remove role'>✕</button>" : "") +
    "</span>"
  );
}

function roleRowsHtml(p) {
  const q = (state.pdrop?.q || "").trim().toLowerCase();
  const list = (p.allRoles || []).filter((r) => !q || r.name.toLowerCase().includes(q));
  if (!list.length) return "<div class='rnone'>no matching roles</div>";
  return list
    .map((r) => {
      const has = (p.roles || []).some((x) => x.id === r.id);
      const locked = !r.assignable;
      return (
        "<button class='rrow" + (has ? " on" : "") + (locked ? " locked" : "") + "' data-role-row='" + r.id + "'" +
        (locked ? " disabled" : "") + ">" +
        "<span class='rdot' style='background:" + esc(roleColor(r.color)) + "'></span>" +
        "<span class='rname'>" + esc(r.name) + "</span>" +
        (r.managed ? "<span class='rtag'>managed</span>" : "") +
        (!r.assignable && !r.managed ? "<span class='rtag'>hierarchy</span>" : "") +
        "<span class='rcheck'>✓</span></button>"
      );
    })
    .join("");
}

function renderProfile() {
  const p = state.pprof;
  const pop = \$("ppop");
  if (!p) return;
  const accent = roleColor(p.topColor || "#5865f2");
  const canManage = Boolean(p.canManage);
  const assign = new Map((p.allRoles || []).map((r) => [r.id, r.assignable]));
  const roles = p.roles || [];
  const open = Boolean(state.pdrop?.open);

  const rolesHtml = p.loading
    ? "<div class='pskel'><span class='spin'></span> loading roles…</div>"
    : "<div class='roles'>" +
      (roles.length ? roles.map((r) => rolePillHtml(r, canManage && assign.get(r.id))).join("") : "<span class='emptyroles'>no roles</span>") +
      "</div>" +
      (p.error ? "<div class='pnote'>" + esc(p.error) + "</div>" : "") +
      (canManage
        ? "<div class='addwrap'><button class='addbtn' id='addRoleBtn'>" + (open ? "− " : "+ ") + "Add role</button>" +
          (open
            ? "<div class='roledrop'><input id='roleSearch' placeholder='Search roles' autocomplete='off' value='" + esc(state.pdrop.q || "") + "'>" +
              "<div class='rlist' id='roleList'>" + roleRowsHtml(p) + "</div></div>"
            : "") +
          "</div>"
        : "<div class='pnote'>The bot needs the Manage Roles permission in this server to change roles.</div>");

  pop.innerHTML =
    "<button class='pclose' id='pclose' title='Close'>✕</button>" +
    "<div class='pbanner' style='background:linear-gradient(135deg, " + esc(accent) + ", #1e1f22)'>" +
    (p.banner ? "<img src='" + esc(p.banner) + "' alt='' style='width:100%;height:100%;object-fit:cover'>" : "") +
    "</div>" +
    "<div class='pbody'>" +
    "<div class='pav'>" + (p.avatar ? "<img src='" + esc(p.avatar) + "' alt=''>" : "") + "</div>" +
    "<div class='pnm'><b>" + esc(p.global || p.username || "user") + "</b>" + (p.bot ? "<span class='pbot'>BOT</span>" : "") + "</div>" +
    "<div class='phandle'>@" + esc(p.username || "unknown") + "</div>" +
    "<div class='pmeta'>" +
    "<div><div class='pk'>Member since</div><div class='pv'>" + esc(fmtDay(p.joined)) + "</div></div>" +
    (p.created ? "<div><div class='pk'>Joined Discord</div><div class='pv'>" + esc(fmtDay(p.created)) + "</div></div>" : "") +
    "<div><div class='pk'>User id</div><div class='pv' style='font-family:var(--mono);font-size:11.5px'>" + esc(p.id) + "</div></div>" +
    "</div>" +
    "<div class='psect'><div class='ph'>Roles <span class='cnt'>" + roles.length + "</span></div>" + rolesHtml + "</div>" +
    "</div>";

  wireProfile(p);
  positionProfile();
  requestAnimationFrame(positionProfile);
}

function wireRoleRows(p) {
  const list = \$("roleList");
  if (!list) return;
  list.querySelectorAll("[data-role-row]").forEach((row) => {
    row.onclick = () => {
      if (row.disabled) return;
      const has = (p.roles || []).some((x) => x.id === row.dataset.roleRow);
      setMemberRole(p, row.dataset.roleRow, !has);
    };
  });
}

function wireProfile(p) {
  const pop = \$("ppop");
  const x = \$("pclose");
  if (x) x.onclick = () => closeProfile();

  pop.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      setMemberRole(p, btn.dataset.remove, false);
    };
  });

  const add = \$("addRoleBtn");
  if (add) {
    add.onclick = () => {
      state.pdrop = { open: !state.pdrop?.open, q: state.pdrop?.q || "" };
      renderProfile();
      const search = \$("roleSearch");
      if (search) search.focus();
    };
  }

  const search = \$("roleSearch");
  if (search) {
    search.oninput = () => {
      state.pdrop.q = search.value;
      const list = \$("roleList");
      if (list) list.innerHTML = roleRowsHtml(p);
      wireRoleRows(p);
    };
    search.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeProfile();
      }
    };
  }

  wireRoleRows(p);
}

async function setMemberRole(p, roleId, add) {
  try {
    await api("/api/member/roles", {
      method: "POST",
      body: JSON.stringify({ guild: state.guildId, user: p.id, role: roleId, action: add ? "add" : "remove" }),
    });
    const meta = (p.allRoles || []).find((r) => r.id === roleId);
    if (add) {
      if (meta && !(p.roles || []).some((r) => r.id === roleId)) {
        p.roles.push(meta);
        p.roles.sort((a, b) => b.position - a.position);
      }
    } else {
      p.roles = (p.roles || []).filter((r) => r.id !== roleId);
    }
    renderProfile();
    loadMembers(state.guildId);
    toast((add ? "Added " : "Removed ") + (meta?.name || "role"));
  } catch (e) {
    toast(e.message);
  }
}

async function openMemberProfile(userId, sourceEl) {
  if (!state.guildId) return;
  const cached = (state.guildMemberList || []).find((m) => m.id === userId) || null;
  state.profileRect = sourceEl && sourceEl.getBoundingClientRect ? sourceEl.getBoundingClientRect() : null;
  state.pdrop = { open: false, q: "" };
  state.pprof = {
    id: userId,
    username: cached?.username || "unknown",
    global: cached?.display || "user",
    avatar: cached?.avatar || "",
    bot: Boolean(cached?.bot),
    joined: cached?.joined || null,
    created: null,
    topColor: null,
    banner: null,
    roles: [],
    allRoles: [],
    canManage: false,
    loading: true,
  };
  \$("ppop").classList.add("show");
  renderProfile();
  try {
    const data = await api(
      "/api/member?guild=" + encodeURIComponent(state.guildId) + "&user=" + encodeURIComponent(userId),
    );
    if (!state.pprof || state.pprof.id !== userId) return;
    state.pprof = { ...data, loading: false };
    renderProfile();
  } catch (e) {
    if (!state.pprof || state.pprof.id !== userId) return;
    state.pprof.loading = false;
    state.pprof.error = e.message;
    renderProfile();
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.pprof) closeProfile();
});

document.addEventListener("mousedown", (e) => {
  if (!state.pprof) return;
  const pop = \$("ppop");
  if (pop.contains(e.target)) return;
  if (e.target.closest(".member, .msg .avatar, .msg .meta .name")) return;
  closeProfile();
});

window.addEventListener("resize", () => positionProfile());

async function openChannel(id, opts = {}) {
  closeProfile();
  state.channelId = id;
  state.view = "channel";
  if (!opts.silent && !opts.fromRoute) {
    const g = state.guild;
    if (g) {
      const ch = g.channels.find((c) => c.id === id);
      setRoute("/server/" + slugify(g.name) + "/" + slugify(ch?.name || "channel"));
    }
  }
  clearReply();
  for (const p of state.pending) URL.revokeObjectURL(p.preview);
  state.pending = [];
  renderPending();
  const ch = state.guild?.channels.find((c) => c.id === id);
  \$("tokensView").style.display = "none";
  \$("home").style.display = "none";
  \$("msgs").style.display = "block";
  \$("composer").style.display = "block";
  \$("topHash").style.display = "flex";
  \$("chanName").textContent = ch?.name || "channel";
  \$("chanTopic").textContent = ch?.topic || "";
  \$("input").placeholder = "Message #" + (ch?.name || "");
  renderChannels();

  try {
    const data = await api("/api/messages?channel=" + encodeURIComponent(id) + "&limit=50");
    state.messages = data.messages;
    state.oldest = state.messages[0]?.id || null;
    state.newest = state.messages[state.messages.length - 1]?.id || null;
    renderMessages();
    \$("scroller").scrollTop = \$("scroller").scrollHeight;
  } catch (e) {
    toast(e.message);
  }
}

async function pollMessages() {
  if (!state.channelId || state.busy || document.hidden) return;
  const ch = state.channelId;
  try {
    const data = await api("/api/messages?channel=" + ch + "&after=" + (state.newest || "0") + "&limit=50");
    if (ch !== state.channelId) return;
    const fresh = data.messages.filter((m) => !state.messages.some((x) => x.id === m.id));
    if (!fresh.length) return;
    const scroller = \$("scroller");
    const atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
    state.messages.push(...fresh);
    state.newest = state.messages[state.messages.length - 1].id;
    renderMessages({ keepScroll: !atBottom });
    if (!atBottom) \$("jump").classList.add("show");
  } catch {}
}

async function loadOlder() {
  if (!state.oldest || !state.channelId) return;
  const data = await api("/api/messages?channel=" + state.channelId + "&before=" + state.oldest + "&limit=50");
  if (!data.messages.length) return;
  state.messages = data.messages.concat(state.messages);
  state.oldest = state.messages[0].id;
  renderMessages({ keepScroll: true });
}

// ---------------- composing ----------------
function setReply(m) {
  state.replyTo = m;
  \$("replyName").textContent = m.author.global;
  \$("replybar").classList.add("show");
  \$("input").focus();
}

function clearReply() {
  state.replyTo = null;
  \$("replybar").classList.remove("show");
}

function autoGrow() {
  const ta = \$("input");
  ta.style.height = "auto";
  ta.style.height = Math.min(ta.scrollHeight, window.innerHeight * 0.5) + "px";
}

function updateSend() {
  const has = \$("input").value.trim().length > 0 || state.pending.length > 0;
  \$("sendBtn").classList.toggle("show", has);
}

function renderPending() {
  const box = \$("attprev");
  box.innerHTML = "";
  state.pending.forEach((p, i) => {
    const el = document.createElement("div");
    el.className = "chip";
    el.innerHTML =
      (p.type.startsWith("image/")
        ? "<img src='" + p.preview + "' alt=''>"
        : "<span class='fi'>" + esc((p.name.split(".").pop() || "FILE").slice(0, 4).toUpperCase()) + "</span>") +
      "<span class='n'>" + esc(p.name) + "</span><button class='x'>✕</button>";
    el.querySelector(".x").onclick = () => {
      URL.revokeObjectURL(p.preview);
      state.pending.splice(i, 1);
      renderPending();
      updateSend();
    };
    box.appendChild(el);
  });
  box.classList.toggle("show", state.pending.length > 0);
  updateSend();
}

async function uploadFiles(files) {
  for (const f of files) {
    if (f.size > 25 * 1024 * 1024) { toast(f.name + " is over 25 MB"); continue; }
    const local = URL.createObjectURL(f);
    const tmp = { id: null, name: f.name, size: f.size, type: f.type || "", preview: local };
    state.pending.push(tmp);
    renderPending();
    try {
      const res = await api("/api/upload?x=1", {
        method: "POST",
        body: f,
        headers: { "x-file-name": encodeURIComponent(f.name), "content-type": f.type || "application/octet-stream" },
      });
      tmp.id = res.id;
    } catch (e) {
      toast("upload failed: " + e.message);
      state.pending = state.pending.filter((p) => p !== tmp);
      renderPending();
    }
  }
}

async function send() {
  const input = \$("input");
  const content = input.value;
  if ((!content.trim() && !state.pending.length) || state.busy) return;
  if (state.pending.some((p) => !p.id)) { toast("still uploading…"); return; }
  state.busy = true;
  try {
    const data = await api("/api/send", {
      method: "POST",
      body: JSON.stringify({
        channel: state.channelId,
        content,
        reply: state.replyTo?.id || null,
        attachments: state.pending.map((p) => p.id),
      }),
    });
    input.value = "";
    autoGrow();
    clearReply();
    for (const p of state.pending) URL.revokeObjectURL(p.preview);
    state.pending = [];
    renderPending();
    state.messages.push(data.message);
    state.newest = data.message.id;
    renderMessages();
    \$("jump").classList.remove("show");
    input.focus();
  } catch (e) {
    toast(e.message);
  } finally {
    state.busy = false;
  }
}

async function editMessage(m, el) {
  const body = el.querySelector(".body");
  const current = m.content;
  const old = body.querySelector(".content");
  const ta = document.createElement("textarea");
  ta.value = current;
  ta.style.cssText = "width:100%;background:#383a40;border:0;border-radius:4px;padding:8px;color:#dbdee1;font:15px var(--font);min-height:60px;resize:vertical";
  const row = document.createElement("div");
  row.style.cssText = "display:flex;gap:8px;margin-top:6px";
  row.innerHTML = "<button class='btn' id='sv'>Save</button><button class='btn ghost' id='cx'>Cancel</button>";
  if (old) {
    old.replaceWith(ta);
    ta.after(row);
  } else {
    body.insertBefore(ta, body.firstChild);
    body.insertBefore(row, ta.nextSibling);
  }
  row.querySelector("#cx").onclick = () => renderMessages({ keepScroll: true });
  row.querySelector("#sv").onclick = async () => {
    try {
      const data = await api("/api/edit", { method: "POST", body: JSON.stringify({ channel: state.channelId, message: m.id, content: ta.value }) });
      const idx = state.messages.findIndex((x) => x.id === m.id);
      if (idx >= 0) state.messages[idx] = data.message;
      renderMessages({ keepScroll: true });
    } catch (e) { toast(e.message); }
  };
  ta.focus();
}

async function deleteMessage(m) {
  if (!confirm("Delete this message?")) return;
  try {
    await api("/api/delete", { method: "POST", body: JSON.stringify({ channel: state.channelId, message: m.id }) });
    state.messages = state.messages.filter((x) => x.id !== m.id);
    renderMessages({ keepScroll: true });
  } catch (e) { toast(e.message); }
}

// ---------------- invite ----------------
let inviteGuild = null;

function openInviteModal(guildId) {
  inviteGuild = guildId;
  const g = state.me.guilds.find((x) => x.id === guildId);
  \$("modalTitle").textContent = "Invite people to " + (g?.name || "server");
  \$("modalSub").textContent = "Create an invite link and copy it to your clipboard.";
  \$("inviteUrl").value = "";
  \$("modalNote").textContent = "";
  \$("inviteCreate").textContent = "Create link";
  \$("modal").classList.add("show");
}

async function createInvite() {
  if (!inviteGuild) return;
  const btn = \$("inviteCreate");
  btn.disabled = true;
  btn.textContent = "Creating…";
  try {
    const res = await api("/api/invite", { method: "POST", body: JSON.stringify({ guild: inviteGuild }) });
    \$("inviteUrl").value = res.url;
    \$("modalNote").textContent = "Channel: #" + res.channel.name + (res.expires ? " · expires " + fmtTime(Date.parse(res.expires)) : " · never expires");
    const ok = await copy(res.url);
    if (!ok) { \$("inviteUrl").select(); }
    btn.textContent = "Create another";
  } catch (e) {
    \$("modalNote").textContent = e.message;
    btn.textContent = "Try again";
  } finally {
    btn.disabled = false;
  }
}

// ---------------- emoji ----------------
const EMOJIS = "😀 😂 😅 😊 😍 😘 😎 🤔 😢 😭 😡 🤬 👍 👎 👏 🙏 💀 🔥 ✨ 🎉 ❤️ 💜 💙 💚 🧡 🖤 🤍 💯 🥳 😴 🤯 🤝 👀 🫡".split(" ");

function renderEmojiPicker() {
  \$("emojis").innerHTML = EMOJIS.map((e) => "<button data-e='" + e + "'>" + e + "</button>").join("");
  \$("emojis").querySelectorAll("[data-e]").forEach((b) => {
    b.onclick = async () => {
      const e = b.dataset.e;
      if (\$("emojipick").dataset.mode === "react" && reactTarget) {
        try {
          await api("/api/react", { method: "POST", body: JSON.stringify({ channel: state.channelId, message: reactTarget.id, emoji: e }) });
          await reloadOne(reactTarget.id);
        } catch (err) { toast(err.message); }
        \$("emojipick").classList.remove("show");
        return;
      }
      const ta = \$("input");
      const start = ta.selectionStart ?? ta.value.length;
      ta.value = ta.value.slice(0, start) + e + ta.value.slice(ta.selectionEnd ?? start);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + e.length;
      autoGrow();
      updateSend();
    };
  });
}

async function reloadOne(id) {
  const data = await api("/api/messages?channel=" + state.channelId + "&limit=50");
  const fresh = data.messages.find((m) => m.id === id);
  if (!fresh) return;
  const idx = state.messages.findIndex((m) => m.id === id);
  if (idx >= 0) state.messages[idx] = fresh;
  rerenderOne(id);
}

// ---------------- console ----------------
async function pollLogs() {
  if (!state.token) return;
  try {
    const data = await api("/api/logs?after=" + (state.logCursor || 0));
    state.logCursor = data.next;
    if (!data.lines.length) return;
    const out = \$("logOut");
    const atBottom = out.scrollHeight - out.scrollTop - out.clientHeight < 40;
    for (const l of data.lines) {
      const div = document.createElement("div");
      const t = new Date(l.t).toLocaleTimeString([], { hour12: false });
      div.className = "line " + (l.level === "error" ? "error" : l.level === "warn" ? "warn" : "");
      div.innerHTML = "<span class='t'>" + t + "</span>" + esc(l.msg);
      out.appendChild(div);
    }
    while (out.children.length > 400) out.firstChild.remove();
    if (atBottom) out.scrollTop = out.scrollHeight;
    \$("logCount").textContent = out.children.length + " lines";
  } catch {}
}

async function execConsole(cmd) {
  if (!cmd.trim()) return;
  const out = \$("logOut");
  const add = (text, cls) => {
    const d = document.createElement("div");
    d.className = "line " + (cls || "");
    d.textContent = "> " + text;
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };
  add(cmd, "cmd");
  state.cmdHistory = state.cmdHistory || [];
  state.cmdHistory.push(cmd);
  try {
    const r = await api("/api/exec", { method: "POST", body: JSON.stringify({ cmd }) });
    for (const line of String(r.output).split("\\n")) {
      const d = document.createElement("div");
      d.className = "line " + (r.ok ? "" : "error");
      d.textContent = line;
      out.appendChild(d);
    }
    out.scrollTop = out.scrollHeight;
    \$("logCount").textContent = out.children.length + " lines";
  } catch (e) {
    add(e.message, "error");
  }
}

// ---------------- boot ----------------
function renderMe() {
  \$("meName").textContent = state.me.user.tag || "bot";
  \$("meAvatar").src = state.me.user.avatar || "";
}

// ---------------- url routing ----------------
function slugify(s) {
  const base = String(s ?? "").normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "");
  return base.toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, "-").replace(/^-+|-+\$/g, "") || "server";
}

function resolveGuildId(slug) {
  const guilds = state.me?.guilds || [];
  const bySlug = guilds.find((g) => slugify(g.name) === slug);
  if (bySlug) return bySlug.id;
  return guilds.find((g) => g.id === slug)?.id || null;
}

function parseRoute() {
  const seg = location.pathname.split("/").filter(Boolean);
  if (seg[0] === "tokens") return { name: "tokens" };
  if (seg[0] === "server" && seg[1]) return { name: "server", serverSlug: seg[1], channelSlug: seg[2] || null };
  if (seg[0] === "guild" && seg[1]) return { name: "channel", guildId: seg[1], channelId: seg[2] || null };
  return { name: "home" };
}

function setRoute(path, replace) {
  if (location.pathname === path) return;
  if (replace) history.replaceState(null, "", path);
  else history.pushState(null, "", path);
}

let applyingRoute = false;
async function applyRoute() {
  if (!state.token || applyingRoute) return;
  applyingRoute = true;
  try {
    const r = parseRoute();
    if (r.name === "tokens") await openTokens(false, { fromRoute: true });
    else if (r.name === "server") {
      const gid = resolveGuildId(r.serverSlug);
      if (!gid) {
        openHome({ fromRoute: true });
        toast("server not found");
      } else await openGuild(gid, { fromRoute: true, channelSlug: r.channelSlug });
    } else if (r.name === "channel") await openGuild(r.guildId, { fromRoute: true, channelId: r.channelId });
    else {
      openHome({ fromRoute: true });
      if (location.pathname === "/" || location.pathname === "/dashboard") setRoute("/servers", true);
    }
  } catch (e) {
    toast(e.message);
  } finally {
    applyingRoute = false;
  }
}

window.addEventListener("popstate", () => { applyingRoute = false; applyRoute(); });

async function boot() {
  state.me = await api("/api/me");
  renderMe();
  renderRail();
  renderHome();
  \$("gate").style.display = "none";
  \$("app").classList.remove("hidden");
  await applyRoute();
  pollLogs();
}

\$("gateGo").onclick = async () => {
  const t = \$("gateToken").value.trim();
  if (!t) return;
  state.token = t;
  localStorage.setItem("questify.dash", t);
  try {
    await boot();
  } catch (e) {
    \$("gateErr").textContent = e.message === "unauthorized" ? "That token was rejected" : e.message;
  }
};
\$("gateToken").addEventListener("keydown", (e) => { if (e.key === "Enter") \$("gateGo").click(); });

const urlTok = new URLSearchParams(location.search).get("token");
if (urlTok) {
  state.token = urlTok;
  localStorage.setItem("questify.dash", urlTok);
  history.replaceState(null, "", location.pathname);
}

\$("guildHead").onclick = () => {
  if (state.guildId) openInviteModal(state.guildId);
  else openHome();
};

\$("inviteBtn").onclick = () => {
  if (state.guildId) openInviteModal(state.guildId);
  else toast("Open a server first");
};

function openHome(opts = {}) {
  closeProfile();
  state.view = "home";
  state.guildId = null;
  state.channelId = null;
  state.guild = null;
  state.messages = [];
  if (!opts.fromRoute) setRoute("/servers");
  \$("tokensView").style.display = "none";
  \$("guildName").textContent = "Servers";
  \$("topHash").style.display = "none";
  renderHome();
}

\$("membersBtn").onclick = () => {
  state.membersOpen = !state.membersOpen;
  \$("members").classList.toggle("hidden", !state.membersOpen);
};
\$("themeBtn").onclick = () => {
  const light = !document.body.classList.contains("light");
  document.body.classList.toggle("light", light);
  localStorage.setItem("questify.theme", light ? "light" : "dark");
};
if (localStorage.getItem("questify.theme") === "light") document.body.classList.add("light");
\$("refreshBtn").onclick = async () => {
  if (state.view === "tokens") return openTokens(true);
  await boot();
  if (state.guildId) openGuild(state.guildId);
};
\$("tokensBtn").onclick = () => openTokens(true);
\$("consoleBtn").onclick = () => {
  const c = \$("console");
  c.classList.toggle("show");
  if (c.classList.contains("show")) {
    \$("logOut").scrollTop = \$("logOut").scrollHeight;
    \$("consoleInput").focus();
  }
};
\$("consoleClear").onclick = () => \$("console").classList.remove("show");
\$("consoleRun").onclick = () => {
  const v = \$("consoleInput").value;
  \$("consoleInput").value = "";
  execConsole(v);
};
\$("consoleInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { const v = e.target.value; e.target.value = ""; execConsole(v); }
  if (e.key === "ArrowUp") {
    const h = state.cmdHistory || [];
    state.cmdIdx = Math.max(0, (state.cmdIdx ?? h.length) - 1);
    e.target.value = h[state.cmdIdx] || "";
    e.preventDefault();
  }
  if (e.key === "ArrowDown") {
    const h = state.cmdHistory || [];
    state.cmdIdx = Math.min(h.length, (state.cmdIdx ?? h.length) + 1);
    e.target.value = h[state.cmdIdx] || "";
    e.preventDefault();
  }
});

\$("input").addEventListener("input", () => {
  autoGrow();
  updateSend();
  const now = Date.now();
  if (state.channelId && now - state.lastTypingPing > 8000) {
    state.lastTypingPing = now;
    api("/api/typing", { method: "POST", body: JSON.stringify({ channel: state.channelId }) }).catch(() => {});
  }
});
\$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  if (e.key === "Escape") clearReply();
});
\$("sendBtn").onclick = send;
\$("replyCancel").onclick = clearReply;

\$("attachBtn").onclick = () => \$("fileInput").click();
\$("fileInput").onchange = (e) => {
  if (e.target.files?.length) uploadFiles([...e.target.files]);
  e.target.value = "";
};

\$("emojiBtn").onclick = () => {
  const pick = \$("emojipick");
  pick.dataset.mode = "insert";
  pick.querySelector(".head").textContent = "Frequently used";
  pick.style.right = "16px";
  pick.style.bottom = "74px";
  pick.classList.toggle("show");
};

document.addEventListener("click", (e) => {
  const pick = \$("emojipick");
  if (!pick.classList.contains("show")) return;
  if (pick.contains(e.target) || e.target.closest("#emojiBtn") || e.target.closest("[data-act='react']")) return;
  pick.classList.remove("show");
});

// drag & drop
const scroller = \$("scroller");
let dragDepth = 0;
scroller.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth++; \$("drag").classList.add("on"); });
scroller.addEventListener("dragover", (e) => e.preventDefault());
scroller.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; \$("drag").classList.remove("on"); } });
scroller.addEventListener("drop", (e) => {
  e.preventDefault();
  dragDepth = 0;
  \$("drag").classList.remove("on");
  if (e.dataTransfer?.files?.length) uploadFiles([...e.dataTransfer.files]);
});

document.addEventListener("paste", (e) => {
  if (!state.channelId) return;
  const items = [...(e.clipboardData?.items || [])];
  const files = items.filter((i) => i.kind === "file").map((i) => i.getAsFile()).filter(Boolean);
  if (files.length) {
    e.preventDefault();
    uploadFiles(files);
  }
});

// infinite scroll up
scroller.addEventListener("scroll", () => {
  if (scroller.scrollTop < 40 && state.oldest && !state.loadingOlder) {
    state.loadingOlder = true;
    loadOlder().finally(() => (state.loadingOlder = false));
  }
  const nearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  if (nearBottom) \$("jump").classList.remove("show");
});
\$("jump").onclick = () => {
  scroller.scrollTop = scroller.scrollHeight;
  \$("jump").classList.remove("show");
};

// modal
\$("modalX").onclick = \$("modalClose").onclick = () => \$("modal").classList.remove("show");
\$("inviteCreate").onclick = createInvite;
\$("copyInvite").onclick = () => {
  const v = \$("inviteUrl").value;
  if (v) copy(v);
  else toast("Create a link first");
};
\$("modal").addEventListener("click", (e) => { if (e.target === \$("modal")) \$("modal").classList.remove("show"); });

document.addEventListener("keydown", (e) => {
  if (e.key === "\`" && e.ctrlKey) { e.preventDefault(); \$("consoleBtn").click(); }
  if (e.key === "Escape") {
    \$("modal").classList.remove("show");
    \$("emojipick").classList.remove("show");
  }
});

renderEmojiPicker();
setInterval(pollMessages, 2600);
setInterval(pollLogs, 3500);
setInterval(() => { if (state.guildId) loadMembers(state.guildId); }, 120000);

document.addEventListener("visibilitychange", () => { if (!document.hidden) pollMessages(); });

// splash
(function splash() {
  const el = \$("splash");
  if (!el) return;
  if (sessionStorage.getItem("questify.splash") === "1") { el.remove(); return; }
  sessionStorage.setItem("questify.splash", "1");
  const tips = [
    "You can drag files straight into a channel to upload them.",
    "Hover a message for reactions, replies, edits and deletes.",
    "Click any member to open their profile and manage their roles.",
    'Press <span class="key">Ctrl</span> + <span class="key">\`</span> for the bot console.',
    "The key icon in the bottom left lists every linked token.",
  ];
  \$("splashTip").innerHTML = tips[Math.floor(Math.random() * tips.length)];
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 420);
  }, 1600);
})();

if (state.token) {
  boot().catch((e) => {
    if (e.message === "unauthorized") lock("Session expired — log in again");
  });
} else {
  \$("gate").style.display = "grid";
}
</script>
</body>
</html>
`;
