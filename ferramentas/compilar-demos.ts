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
const dirFontesPublic = path.join(__dirname, '..', 'public', 'src');
fs.mkdirSync(dirSaida, { recursive: true });
fs.mkdirSync(dirFontesPublic, { recursive: true });

for (const nomeDemo of fs.readdirSync(dirDemos)) {
    const pastaDemo = path.join(dirDemos, nomeDemo);
    if (!fs.statSync(pastaDemo).isDirectory()) continue;
    const arquivoPop = fs.readdirSync(pastaDemo).find(f => f.endsWith('.pop'));
    if (!arquivoPop) continue;

    const conteudo = fs.readFileSync(path.join(pastaDemo, arquivoPop), 'utf8');
    fs.writeFileSync(path.join(dirFontesPublic, `${nomeDemo}.pop`), conteudo, 'utf8');

    const linhas = conteudo.split(/\r?\n/);
    const resolvido = new PipelineResolucao().executar(linhas);
    const usaModulosAgnosticos = resolvido.externas.some(e => !e.biblioteca.toLowerCase().endsWith('.dll'));
    if (usaModulosAgnosticos) {
        console.log(`Fonte agnóstico copiado (aguardando suporte em @designliquido/portugues-puro-wasm): ${nomeDemo}`);
        continue;
    }

    const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: nomeDemo });
    const destino = path.join(dirSaida, `${nomeDemo}.wasm`);
    ligarParaWasm(ir, destino, false);
    console.log(`Compilado: ${destino}`);
}
