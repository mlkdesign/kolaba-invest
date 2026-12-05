// Build the authenticated admin from its source checkout, rather than copying an old hosted bundle.
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const source=path.resolve(process.argv[2]||'../kolaba-survey/admin-web');
const out=path.resolve('public/admin');
execFileSync('npx',['tsc','-p','.', '--noEmit'],{cwd:source,stdio:'inherit'});
execFileSync('npx',['vite','build','--base','/admin/','--outDir',out,'--emptyOutDir'],{cwd:source,stdio:'inherit'});
