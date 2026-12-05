import fs from 'node:fs';
const base=fs.readFileSync('dist/index.html','utf8');
function html(title,description,path,body){return base.replace(/<title>.*?<\/title>/,`<title>${title}</title>`).replace(/(<meta name="description" content=")[^"]*/,`$1${description}`).replace('<div id="root"></div>',`<div id="root">${body}</div>`).replace('</head>',`<link rel="canonical" href="https://kolaba.app${path}"/><meta property="og:title" content="${title}"/><meta property="og:description" content="${description}"/><meta property="og:type" content="website"/><meta property="og:url" content="https://kolaba.app${path}"/></head>`);}
fs.writeFileSync('dist/index.html',html('KOLABA — Coming soon','KOLABA. Coming soon.','/','<main><h1>KOLABA. Coming soon.</h1></main>'));
for(const path of ['invest','investors']){fs.mkdirSync(`dist/${path}`,{recursive:true});fs.writeFileSync(`dist/${path}/index.html`,html('KOLABA — Private Investment Opportunity','KOLABA — private investor presentation.',`/${path}`,'<main><h1>KOLABA — Investor presentation</h1></main>'));}
fs.mkdirSync('dist/review',{recursive:true});fs.writeFileSync('dist/review/index.html',html('UGC market research','Share how you find clients, promote your services and work with brands. A short UGC creator survey in English, Ukrainian and Russian.','/review','<main><h1>UGC market research</h1><p>How do you find your next client?</p></main>'));
fs.copyFileSync('dist/index.html','dist/404.html');
if(!fs.existsSync('dist/admin/index.html'))throw Error('Build the admin into public/admin before packaging');
console.log('Packaged /, /review, /invest, /investors and /admin');
