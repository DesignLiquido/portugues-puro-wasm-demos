import Module from 'module';
const origResolve = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (request: string, parent: any, isMain: boolean, options: any) {
    if (request === '@designliquido/portugues-puro-wasm') {
        request = caminho.resolve(__dirname, '..', '..', 'portugues-puro-wasm', 'dist', 'index.js');
    } else if (request === '@designliquido/portugues-puro-llvm') {
        request = caminho.resolve(__dirname, '..', '..', 'portugues-puro-llvm', 'dist', 'index.js');
    } else if (request.startsWith('@designliquido/portugues-puro-llvm/')) {
        const sub = request.slice('@designliquido/portugues-puro-llvm/'.length);
        request = caminho.resolve(__dirname, '..', '..', 'portugues-puro-llvm', 'dist', `${sub}.js`);
    }
    return origResolve.call(this, request, parent, isMain, options);
};

import * as sistemaArquivos from 'fs';
import * as caminho from 'path';
import { PipelineResolucao } from '@designliquido/portugues-puro/resolvedor/pipeline-resolucao';
import { CompiladorWasm, ligarParaWasm } from '@designliquido/portugues-puro-wasm';

const dirDemos = caminho.join(__dirname, '..', 'demos');
const dirSaida = caminho.join(__dirname, '..', 'public', 'wasm');
const dirFontesPublic = caminho.join(__dirname, '..', 'public', 'src');
sistemaArquivos.mkdirSync(dirSaida, { recursive: true });
sistemaArquivos.mkdirSync(dirFontesPublic, { recursive: true });

for (const nomeDemo of sistemaArquivos.readdirSync(dirDemos)) {
    const pastaDemo = caminho.join(dirDemos, nomeDemo);
    if (!sistemaArquivos.statSync(pastaDemo).isDirectory()) continue;
    const arquivoPop = sistemaArquivos.readdirSync(pastaDemo).find(f => f.endsWith('.pop'));
    if (!arquivoPop) continue;

    const conteudo = sistemaArquivos.readFileSync(caminho.join(pastaDemo, arquivoPop), 'utf8');
    sistemaArquivos.writeFileSync(caminho.join(dirFontesPublic, `${nomeDemo}.pop`), conteudo, 'utf8');

    const linhas = conteudo.split(/\r?\n/);
    const resolvido = new PipelineResolucao().executar(linhas);
    const usaModulosAgnosticos = resolvido.externas.some(e => !e.biblioteca.toLowerCase().endsWith('.dll'));
    if (usaModulosAgnosticos) {
        console.log(`Fonte agnóstico copiado (aguardando suporte em @designliquido/portugues-puro-wasm): ${nomeDemo}`);
        continue;
    }

    const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: nomeDemo });
    const destino = caminho.join(dirSaida, `${nomeDemo}.wasm`);
    ligarParaWasm(ir, destino, false);
    console.log(`Compilado: ${destino}`);
}
