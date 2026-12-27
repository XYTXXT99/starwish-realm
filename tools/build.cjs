const fs=require('node:fs')
const esbuild=require(require.resolve('esbuild',{paths:[process.cwd(),process.cwd()+'/.local']}))
esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,outfile:'game.js',target:['safari16','chrome106','firefox107'],format:'iife',legalComments:'none',charset:'utf8',minify:true})
console.log('Bundled',fs.statSync('game.js').size,'bytes')

require('./release.cjs')()
