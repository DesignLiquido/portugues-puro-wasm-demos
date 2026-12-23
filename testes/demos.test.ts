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
            const fatias: any[] = [];
            const { env } = criarImportsHostWasm({
                aoRetangulo: (x, y, w, h, fill) => retangulos.push({ x, y, w, h, fill }),
                aoElipse: (cx, cy, rx, ry, fill) => elipses.push({ cx, cy, rx, ry, fill }),
                aoFatia: (cx, cy, rx, ry, _a1, _a2, fill) => fatias.push({ cx, cy, rx, ry, fill })
            });

            const { instance } = await WebAssembly.instantiate(bytes, { env });
            const main = instance.exports.main as () => number;
            expect(main()).toBe(0);

            expect(retangulos).toHaveLength(1);
            expect(retangulos[0]).toEqual({ x: 0, y: 0, w: 400, h: 400, fill: 'rgb(255, 255, 255)' });
            expect(fatias).toHaveLength(1);
            expect(fatias[0].fill).toBe('rgb(255, 255, 255)');
            expect(elipses).toHaveLength(5);
            expect(elipses[0]).toEqual({ cx: 200, cy: 200, rx: 160, ry: 160, fill: 'rgb(0, 0, 0)' });
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    }, 15000);

    it('compila e executa circulo-cromatico.pop gerando uma roda cromática de 12 fatias em WASM', async () => {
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

            const fatias: any[] = [];
            const { env } = criarImportsHostWasm({
                aoFatia: (cx, cy, rx, ry, _a1, _a2, fill) => fatias.push({ cx, cy, rx, ry, fill })
            });

            const { instance } = await WebAssembly.instantiate(bytes, { env });
            const main = instance.exports.main as () => number;
            expect(main()).toBe(0);

            expect(fatias).toHaveLength(12);
            expect(fatias[0].rx).toBe(160);
            expect(fatias[0].fill).toBe('rgb(255, 0, 0)');
            expect(fatias[4].fill).toBe('rgb(0, 255, 0)');
            expect(fatias[8].fill).toBe('rgb(0, 0, 255)');
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });

    it('compila e executa ola-mundo-visual.pop lendo texto e fonte da memória linear WASM', async () => {
        const caminhoPop = path.join(__dirname, '..', 'demos', 'ola-mundo-visual', 'ola-mundo-visual.pop');
        const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);

        const resolvido = new PipelineResolucao().executar(linhas);
        expect(resolvido.erros).toHaveLength(0);

        const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'ola-mundo-visual' });
        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
        const arquivoWasm = path.join(tempDir, 'ola-mundo-visual.wasm');

        try {
            ligarParaWasm(ir, arquivoWasm, false);
            const bytes = fs.readFileSync(arquivoWasm);

            let memoria: WebAssembly.Memory | undefined;
            const textos: any[] = [];
            const { env } = criarImportsHostWasm({
                obterMemoria: () => memoria,
                aoTexto: (texto, x, y, cor, fonte) => textos.push({ texto, x, y, cor, fonte })
            });

            const { instance } = await WebAssembly.instantiate(bytes, { env });
            memoria = instance.exports.memory as WebAssembly.Memory;
            const main = instance.exports.main as () => number;
            expect(main()).toBe(0);

            expect(textos).toHaveLength(1);
            expect(textos[0]).toEqual({
                texto: 'Olá, Mundo Visual!',
                x: 80,
                y: 200,
                cor: 'rgb(0, 0, 255)',
                fonte: '28px Georgia'
            });
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });

    describe('Variantes Agnósticas de Plataforma (Proposta Plano 06)', () => {
        it.each([
            ['yin-yang-agnostico', ['graficos']],
            ['circulo-cromatico-agnostico', ['cores', 'graficos']],
            ['ola-mundo-visual-agnostico', ['graficos']],
        ])('%s.pop resolve sem erros e sem dependências de DLLs Windows', (nomeDemo, modulosEsperados) => {
            const caminhoPop = path.join(__dirname, '..', 'demos', nomeDemo, `${nomeDemo}.pop`);
            const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);

            const resolvido = new PipelineResolucao().executar(linhas);
            expect(resolvido.erros).toHaveLength(0);
            expect(resolvido.externas.length).toBeGreaterThan(0);

            const bibliotecas = [...new Set(resolvido.externas.map(e => e.biblioteca))].sort();
            expect(bibliotecas).toEqual([...modulosEsperados].sort());
            expect(bibliotecas.some(b => b.toLowerCase().endsWith('.dll'))).toBe(false);
        });

        it('compila e executa yin-yang-agnostico.pop em módulo WebAssembly real', async () => {
            const caminhoPop = path.join(__dirname, '..', 'demos', 'yin-yang-agnostico', 'yin-yang-agnostico.pop');
            const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);
            const resolvido = new PipelineResolucao().executar(linhas);
            expect(resolvido.erros).toHaveLength(0);

            const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'yin-yang-agnostico' });
            const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
            const arquivoWasm = path.join(tempDir, 'yin-yang-agnostico.wasm');

            try {
                ligarParaWasm(ir, arquivoWasm, false);
                const bytes = fs.readFileSync(arquivoWasm);

                const retangulos: any[] = [];
                const elipses: any[] = [];
                const fatias: any[] = [];
                const { env } = criarImportsHostWasm({
                    aoRetangulo: (x, y, w, h, fill) => retangulos.push({ x, y, w, h, fill }),
                    aoElipse: (cx, cy, rx, ry, fill) => elipses.push({ cx, cy, rx, ry, fill }),
                    aoFatia: (cx, cy, rx, ry, _a1, _a2, fill) => fatias.push({ cx, cy, rx, ry, fill })
                });

                const { instance } = await WebAssembly.instantiate(bytes, { env });
                expect((instance.exports.main as () => number)()).toBe(0);
                expect(retangulos).toHaveLength(1);
                expect(fatias).toHaveLength(1);
                expect(elipses).toHaveLength(5);
            } finally {
                fs.rmSync(tempDir, { recursive: true, force: true });
            }
        });

        it('compila e executa circulo-cromatico-agnostico.pop gerando 12 fatias em WASM', async () => {
            const caminhoPop = path.join(__dirname, '..', 'demos', 'circulo-cromatico-agnostico', 'circulo-cromatico-agnostico.pop');
            const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);
            const resolvido = new PipelineResolucao().executar(linhas);
            expect(resolvido.erros).toHaveLength(0);

            const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'circulo-cromatico-agnostico' });
            const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
            const arquivoWasm = path.join(tempDir, 'circulo-cromatico-agnostico.wasm');

            try {
                ligarParaWasm(ir, arquivoWasm, false);
                const bytes = fs.readFileSync(arquivoWasm);

                const fatias: any[] = [];
                const { env } = criarImportsHostWasm({
                    aoFatia: (cx, cy, rx, ry, _a1, _a2, fill) => fatias.push({ cx, cy, rx, ry, fill })
                });

                const { instance } = await WebAssembly.instantiate(bytes, { env });
                expect((instance.exports.main as () => number)()).toBe(0);
                expect(fatias).toHaveLength(12);
                expect(fatias[0].fill).toBe('rgb(255, 0, 0)');
                expect(fatias[4].fill).toBe('rgb(0, 255, 0)');
                expect(fatias[8].fill).toBe('rgb(0, 0, 255)');
            } finally {
                fs.rmSync(tempDir, { recursive: true, force: true });
            }
        });

        it('compila e executa ola-mundo-visual-agnostico.pop em WASM', async () => {
            const caminhoPop = path.join(__dirname, '..', 'demos', 'ola-mundo-visual-agnostico', 'ola-mundo-visual-agnostico.pop');
            const linhas = fs.readFileSync(caminhoPop, 'utf8').split(/\r?\n/);
            const resolvido = new PipelineResolucao().executar(linhas);
            expect(resolvido.erros).toHaveLength(0);

            const { ir } = new CompiladorWasm().compilarIr(resolvido, { nomeModulo: 'ola-mundo-visual-agnostico' });
            const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-demo-'));
            const arquivoWasm = path.join(tempDir, 'ola-mundo-visual-agnostico.wasm');

            try {
                ligarParaWasm(ir, arquivoWasm, false);
                const bytes = fs.readFileSync(arquivoWasm);

                let memoria: WebAssembly.Memory | undefined;
                const textos: any[] = [];
                const { env } = criarImportsHostWasm({
                    obterMemoria: () => memoria,
                    aoTexto: (texto, x, y, cor, fonte) => textos.push({ texto, x, y, cor, fonte })
                });

                const { instance } = await WebAssembly.instantiate(bytes, { env });
                memoria = instance.exports.memory as WebAssembly.Memory;
                expect((instance.exports.main as () => number)()).toBe(0);
                expect(textos).toEqual([{
                    texto: 'Olá, Mundo Visual!',
                    x: 80,
                    y: 200,
                    cor: 'rgb(0, 0, 255)',
                    fonte: '28px Georgia'
                }]);
            } finally {
                fs.rmSync(tempDir, { recursive: true, force: true });
            }
        });
    });
});
