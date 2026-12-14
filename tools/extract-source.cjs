const fs = require('fs');
const path = require('path');
const vm = require('vm');
const source = process.argv[2];
if (!source) throw new Error('Pass the source project folder');
const ts = require(path.join(source, 'node_modules/typescript'));
const cache = {};
function load(file) {
 file = file.replace(/^~\//, source + '/');
 if (!path.extname(file)) file += '.ts';
 if (cache[file]) return cache[file];
 if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
 const exports = {}; cache[file] = exports;
 const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 vm.runInNewContext('(function(require,exports,module){'+code+'\n})', {})(p => load(p.startsWith('.') ? path.resolve(path.dirname(file),p) : p),exports,{exports});
 return exports;
}
function russian(value) {
 if (Array.isArray(value)) return value.map(russian);
 if (value && typeof value === 'object') {
  if ('ru' in value) return russian(value.ru);
  return Object.fromEntries(Object.entries(value).filter(([k,v])=>typeof v !== 'function' && k !== 'uz' && k !== 'en').map(([k,v])=>[k,russian(v)]));
 }
 return value;
}
const result = {translations:load(source+'/i18n/locales/ru.json'), configs:{}, pages:{}};
for (const file of fs.readdirSync(source+'/shared/config')) {
 if (!/\.(ts|json)$/.test(file)) continue;
 result.configs[file.replace(/\.(ts|json)$/,'')] = russian(load(source+'/shared/config/'+file));
}
function walk(dir) {return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(dir+'/'+d.name):[dir+'/'+d.name]);}
for (const file of walk(source+'/pages').filter(f=>f.endsWith('.vue'))) {
 const text = fs.readFileSync(file,'utf8');
 const script = text.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] || '';
 const ast = ts.createSourceFile(file,script,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 const extracted={};
 for (const statement of ast.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const d of statement.declarationList.declarations) {
   if (!d.initializer || !ts.isIdentifier(d.name)) continue;
   if (!['content','dictionary','directoryContent'].includes(d.name.text)) continue;
   try {const code=ts.transpileModule('const data = '+d.initializer.getText(ast)+'; data;', {compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText; extracted[d.name.text]=russian(vm.runInNewContext(code,{}));} catch(e) {throw new Error(file+': '+e.message);}
  }
 }
 result.pages[path.relative(source+'/pages',file).replace(/\.vue$/,'')]={...extracted, legacyKeys:[...text.matchAll(/legacy(?:Text|Title)\('([^']+)'\)/g)].map(m=>m[1])};
}
fs.writeFileSync('data/source-ru.json',JSON.stringify(result,null,2)+'\n');
console.log('Extracted '+Object.keys(result.pages).length+' page definitions and Russian configuration.');
