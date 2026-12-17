import Module from 'module';
const origResolve = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (request: string, parent: any, isMain: boolean, options: any) {
    if (request === '@designliquido/portugues-puro-wasm') {
        request = path.resolve(__dirname, '..', '..', 'portugues-puro-wasm', 'dist', 'index.js');
    } else if (request === '@designliquido/portugues-puro-llvm') {
        request = path.resolve(__dirname, '..', '..', 'portugues-puro-llvm', 'dist', 'index.js');
    } else if (request.startsWith('@designliquido/portugues-puro-llvm/')) {
        const sub = request.slice('@designliquido/portugues-puro-llvm/'.length);
        request = path.resolve(__dirname, '..', '..', 'portugues-puro-llvm', 'dist', `${sub}.js`);
    }
    return origResolve.call(this, request, parent, isMain, options);
};

import * as fs from 'fs';
import * as path from 'path';
import { PipelineResolucao } from '@designliquido/portugues-puro/resolvedor/pipeline-resolucao';
import { CompiladorWasm, ligarParaWasm } from '@designliquido/portugues-puro-wasm';

const dirDemos = path.join(__dirname, '..', 'demos');
const dirSaida = path.join(__dirname, '..', 'public', 'wasm');
fs.mkdirSync(dirSaida, { recursive: true });

for (const nomeDemo of fs.readdirSync(dirDemos)) {
    const pastaDemo = path.join(dirDemos, nomeDemo);
    if (!fs.statSync(pastaDemo).isDirectory()) continue;
    const arquivoPop = fs.readdirSync(pastaDemo).find(f => f.endsWith('.pop'));
    if (!arquivoPop) continue;

    const linhas = fs.readFileSync(path.join(pastaDemo, arquivoPop), 'utf8').split(/\r?\n/);
    const resolvido = new PipelineResolucao().executar(linhas);
    const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: nomeDemo });
    const destino = path.join(dirSaida, `${nomeDemo}.wasm`);
    ligarParaWasm(ir, destino, false);
    console.log(`Compilado: ${destino}`);
}
