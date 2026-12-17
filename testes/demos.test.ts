import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PipelineResolucao } from '@designliquido/portugues-puro/resolvedor/pipeline-resolucao';
import { CompiladorWasm, criarImportsHostWasm, ligarParaWasm } from '@designliquido/portugues-puro-wasm';

describe('Demos Gráficas Português Puro -> WASM (Execução Real)', () => {
    it('compila e executa yin-yang.pop em módulo WebAssembly real', async () => {
        const caminhoPop = path.join(__dirname, '..', 'demos', 'yin-yang', 'yin-yang.pop');
        const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);

        const resolvido = new PipelineResolucao().executar(linhas);
        expect(resolvido.erros).toHaveLength(0);

        const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'yin-yang' });
        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
        const arquivoWasm = path.join(tempDir, 'yin-yang.wasm');

        try {
            ligarParaWasm(ir, arquivoWasm, false);
            const bytes = fs.readFileSync(arquivoWasm);

            const retangulos: any[] = [];
            const elipses: any[] = [];
            const env = criarImportsHostWasm({
                aoRetangulo: (x, y, w, h, fill) => retangulos.push({ x, y, w, h, fill }),
                aoElipse: (cx, cy, rx, ry, fill) => elipses.push({ cx, cy, rx, ry, fill })
            });

            const { instance } = await WebAssembly.instantiate(bytes, { env });
            const main = instance.exports.main as () => number;
            expect(main()).toBe(0);

            expect(retangulos).toHaveLength(1);
            expect(retangulos[0]).toEqual({ x: 0, y: 0, w: 400, h: 400, fill: 'rgb(255, 255, 255)' });
            expect(elipses).toHaveLength(4);
            expect(elipses[0]).toEqual({ cx: 200, cy: 200, rx: 160, ry: 160, fill: 'rgb(0, 0, 0)' });
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });

    it('compila e executa circulo-cromatico.pop com laço Itere/Reitere em WASM', async () => {
        const caminhoPop = path.join(__dirname, '..', 'demos', 'circulo-cromatico', 'circulo-cromatico.pop');
        const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);

        const resolvido = new PipelineResolucao().executar(linhas);
        expect(resolvido.erros).toHaveLength(0);

        const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'circulo-cromatico' });
        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
        const arquivoWasm = path.join(tempDir, 'circulo-cromatico.wasm');

        try {
            ligarParaWasm(ir, arquivoWasm, false);
            const bytes = fs.readFileSync(arquivoWasm);

            const elipses: any[] = [];
            const env = criarImportsHostWasm({
                aoElipse: (cx, cy, rx, ry, fill) => elipses.push({ cx, cy, rx, ry, fill })
            });

            const { instance } = await WebAssembly.instantiate(bytes, { env });
            const main = instance.exports.main as () => number;
            expect(main()).toBe(0);

            expect(elipses).toHaveLength(6);
            expect(elipses[0].rx).toBe(20);
            expect(elipses[5].rx).toBe(145);
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });
});
