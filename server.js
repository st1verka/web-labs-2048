const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = new Map([['/','text/html'],['/index.html','text/html'],['/app.js','text/javascript'],['/game.js','text/javascript'],['/style.css','text/css']]);
http.createServer((req,res) => {
  const url = req.url.split('?')[0];
  if (!files.has(url)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader('Content-Type', files.get(url)+'; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.end(fs.readFileSync(path.join(__dirname,url==='/'?'index.html':url)));
}).listen(8048,'127.0.0.1',()=>console.log('http://127.0.0.1:8048/'));
